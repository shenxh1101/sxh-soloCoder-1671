import { Router } from 'express';
import { AppDataSource } from '../config/dataSource';
import { MedicalRecord } from '../entities/MedicalRecord';
import { Patient } from '../entities/Patient';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, notFoundResponse } from '../utils/response';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { page = '1', pageSize = '20', patientId, doctorId } = req.query;

    const recordRepo = AppDataSource.getRepository(MedicalRecord);
    const query = recordRepo.createQueryBuilder('record')
      .leftJoinAndSelect('record.patient', 'patient')
      .leftJoinAndSelect('record.doctor', 'doctor');

    if (patientId) {
      query.where('record.patientId = :patientId', { patientId });
    }

    if (doctorId) {
      query.andWhere('record.doctorId = :doctorId', { doctorId });
    }

    query.orderBy('record.createdAt', 'DESC');

    const [records, total] = await query
      .skip((+page - 1) * +pageSize)
      .take(+pageSize)
      .getManyAndCount();

    return successResponse(res, records, '查询成功', {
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
    const recordRepo = AppDataSource.getRepository(MedicalRecord);

    const record = await recordRepo.findOne({
      where: { id },
      relations: ['patient', 'doctor', 'treatments', 'treatments.doctor']
    });

    if (!record) {
      return notFoundResponse(res, '病历不存在');
    }

    return successResponse(res, record);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { patientId, diagnosis, examination, treatmentPlan, notes } = req.body;

    if (!patientId || !diagnosis) {
      return errorResponse(res, '请填写必填字段');
    }

    const patientRepo = AppDataSource.getRepository(Patient);
    const patient = await patientRepo.findOne({ where: { id: patientId } });
    if (!patient) {
      return notFoundResponse(res, '患者不存在');
    }

    const recordRepo = AppDataSource.getRepository(MedicalRecord);
    const record = recordRepo.create({
      patientId,
      doctorId: req.user?.id,
      diagnosis,
      examination,
      treatmentPlan,
      notes
    });

    await recordRepo.save(record);

    patient.lastVisitDate = new Date();
    patient.isActive = true;
    await patientRepo.save(patient);

    const savedRecord = await recordRepo.findOne({
      where: { id: record.id },
      relations: ['patient', 'doctor']
    });

    return successResponse(res, savedRecord, '病历创建成功');
  } catch (error) {
    return errorResponse(res, '创建失败: ' + (error as Error).message);
  }
});

router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { diagnosis, examination, treatmentPlan, notes } = req.body;

    const recordRepo = AppDataSource.getRepository(MedicalRecord);
    const record = await recordRepo.findOne({ where: { id } });

    if (!record) {
      return notFoundResponse(res, '病历不存在');
    }

    Object.assign(record, {
      diagnosis,
      examination,
      treatmentPlan,
      notes
    });

    await recordRepo.save(record);

    const savedRecord = await recordRepo.findOne({
      where: { id },
      relations: ['patient', 'doctor', 'treatments']
    });

    return successResponse(res, savedRecord, '更新成功');
  } catch (error) {
    return errorResponse(res, '更新失败: ' + (error as Error).message);
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const recordRepo = AppDataSource.getRepository(MedicalRecord);

    const record = await recordRepo.findOne({ where: { id } });
    if (!record) {
      return notFoundResponse(res, '病历不存在');
    }

    await recordRepo.remove(record);
    return successResponse(res, null, '删除成功');
  } catch (error) {
    return errorResponse(res, '删除失败: ' + (error as Error).message);
  }
});

export const medicalRecordRoutes = router;
