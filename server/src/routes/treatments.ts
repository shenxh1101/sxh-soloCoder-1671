import { Router } from 'express';
import dayjs from 'dayjs';
import { AppDataSource } from '../config/dataSource';
import { TreatmentRecord } from '../entities/TreatmentRecord';
import { Patient } from '../entities/Patient';
import { Doctor } from '../entities/Doctor';
import { Reminder, ReminderStatus } from '../entities/Reminder';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, notFoundResponse } from '../utils/response';
import { generateReminderMessage } from '../utils/sms';
import { config, TREATMENT_TYPE_NAMES } from '../config';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const {
      page = '1',
      pageSize = '20',
      patientId,
      doctorId,
      treatmentType,
      startDate,
      endDate,
      hasFollowUp
    } = req.query;

    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);
    const query = treatmentRepo.createQueryBuilder('treatment')
      .leftJoinAndSelect('treatment.patient', 'patient')
      .leftJoinAndSelect('treatment.doctor', 'doctor')
      .leftJoinAndSelect('treatment.medicalRecord', 'medicalRecord');

    if (patientId) {
      query.where('treatment.patientId = :patientId', { patientId });
    }

    if (doctorId) {
      query.andWhere('treatment.doctorId = :doctorId', { doctorId });
    }

    if (treatmentType) {
      query.andWhere('treatment.treatmentType = :treatmentType', { treatmentType });
    }

    if (startDate) {
      query.andWhere('treatment.createdAt >= :startDate', { startDate: new Date(startDate as string) });
    }

    if (endDate) {
      query.andWhere('treatment.createdAt <= :endDate', { endDate: new Date(endDate as string) });
    }

    if (hasFollowUp === 'true') {
      query.andWhere('treatment.nextFollowUpDate IS NOT NULL');
    } else if (hasFollowUp === 'false') {
      query.andWhere('treatment.nextFollowUpDate IS NULL');
    }

    query.orderBy('treatment.createdAt', 'DESC');

    const [treatments, total] = await query
      .skip((+page - 1) * +pageSize)
      .take(+pageSize)
      .getManyAndCount();

    return successResponse(res, treatments, '查询成功', {
      total,
      page: +page,
      pageSize: +pageSize
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

    const treatment = await treatmentRepo.findOne({
      where: { id },
      relations: ['patient', 'doctor', 'medicalRecord']
    });

    if (!treatment) {
      return notFoundResponse(res, '治疗记录不存在');
    }

    return successResponse(res, treatment);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const {
      patientId,
      doctorId,
      medicalRecordId,
      treatmentType,
      toothPosition,
      cost,
      description,
      nextFollowUpDate,
      notes
    } = req.body;

    if (!patientId || !doctorId || !treatmentType || !toothPosition || cost === undefined) {
      return errorResponse(res, '请填写必填字段');
    }

    if (cost < 0) {
      return errorResponse(res, '费用不能为负数');
    }

    const patientRepo = AppDataSource.getRepository(Patient);
    const patient = await patientRepo.findOne({ where: { id: patientId } });
    if (!patient) {
      return notFoundResponse(res, '患者不存在');
    }

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const doctor = await doctorRepo.findOne({ where: { id: doctorId } });
    if (!doctor) {
      return notFoundResponse(res, '医生不存在');
    }

    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);
    const treatment = treatmentRepo.create({
      patientId,
      doctorId,
      medicalRecordId,
      treatmentType,
      toothPosition,
      cost: Number(cost),
      description,
      nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null,
      notes
    });

    await treatmentRepo.save(treatment);

    patient.lastVisitDate = new Date();
    patient.isActive = true;
    await patientRepo.save(patient);

    if (nextFollowUpDate) {
      const reminderRepo = AppDataSource.getRepository(Reminder);
      const scheduledDate = dayjs(nextFollowUpDate).subtract(config.reminderDaysBefore, 'day').toDate();
      const followUpDateStr = dayjs(nextFollowUpDate).format('YYYY年MM月DD日');
      
      const reminder = reminderRepo.create({
        patientId,
        treatmentRecordId: treatment.id,
        scheduledDate,
        status: ReminderStatus.PENDING,
        message: generateReminderMessage(patient.name, followUpDateStr)
      });
      await reminderRepo.save(reminder);
    }

    const savedTreatment = await treatmentRepo.findOne({
      where: { id: treatment.id },
      relations: ['patient', 'doctor', 'medicalRecord']
    });

    return successResponse(res, savedTreatment, '治疗记录创建成功');
  } catch (error) {
    return errorResponse(res, '创建失败: ' + (error as Error).message);
  }
});

router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const {
      doctorId,
      treatmentType,
      toothPosition,
      cost,
      description,
      nextFollowUpDate,
      notes
    } = req.body;

    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);
    const treatment = await treatmentRepo.findOne({ where: { id } });

    if (!treatment) {
      return notFoundResponse(res, '治疗记录不存在');
    }

    if (cost !== undefined && cost < 0) {
      return errorResponse(res, '费用不能为负数');
    }

    if (doctorId) {
      const doctorRepo = AppDataSource.getRepository(Doctor);
      const doctor = await doctorRepo.findOne({ where: { id: doctorId } });
      if (!doctor) {
        return notFoundResponse(res, '医生不存在');
      }
    }

    const oldFollowUpDate = treatment.nextFollowUpDate;
    const newFollowUpDate = nextFollowUpDate ? new Date(nextFollowUpDate) : null;

    Object.assign(treatment, {
      doctorId: doctorId || treatment.doctorId,
      treatmentType,
      toothPosition,
      cost: cost !== undefined ? Number(cost) : treatment.cost,
      description,
      nextFollowUpDate: newFollowUpDate,
      notes
    });

    await treatmentRepo.save(treatment);

    if (oldFollowUpDate?.getTime() !== newFollowUpDate?.getTime()) {
      const reminderRepo = AppDataSource.getRepository(Reminder);
      await reminderRepo.delete({ treatmentRecordId: id });

      if (newFollowUpDate) {
        const patientRepo = AppDataSource.getRepository(Patient);
        const patient = await patientRepo.findOne({ where: { id: treatment.patientId } });
        
        if (patient) {
          const scheduledDate = dayjs(newFollowUpDate).subtract(config.reminderDaysBefore, 'day').toDate();
          const followUpDateStr = dayjs(newFollowUpDate).format('YYYY年MM月DD日');
          
          const reminder = reminderRepo.create({
            patientId: treatment.patientId,
            treatmentRecordId: id,
            scheduledDate,
            status: ReminderStatus.PENDING,
            message: generateReminderMessage(patient.name, followUpDateStr)
          });
          await reminderRepo.save(reminder);
        }
      }
    }

    const savedTreatment = await treatmentRepo.findOne({
      where: { id },
      relations: ['patient', 'doctor', 'medicalRecord']
    });

    return successResponse(res, savedTreatment, '更新成功');
  } catch (error) {
    return errorResponse(res, '更新失败: ' + (error as Error).message);
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

    const treatment = await treatmentRepo.findOne({ where: { id } });
    if (!treatment) {
      return notFoundResponse(res, '治疗记录不存在');
    }

    const reminderRepo = AppDataSource.getRepository(Reminder);
    await reminderRepo.delete({ treatmentRecordId: id });

    await treatmentRepo.remove(treatment);
    return successResponse(res, null, '删除成功');
  } catch (error) {
    return errorResponse(res, '删除失败: ' + (error as Error).message);
  }
});

router.get('/types/list', authMiddleware, (req, res) => {
  const types = Object.entries(TREATMENT_TYPE_NAMES).map(([key, name]) => ({
    value: key,
    label: name
  }));
  return successResponse(res, types);
});

export const treatmentRoutes = router;
