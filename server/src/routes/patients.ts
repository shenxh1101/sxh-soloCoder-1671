import { Router } from 'express';
import { AppDataSource } from '../config/dataSource';
import { Patient } from '../entities/Patient';
import { MedicalRecord } from '../entities/MedicalRecord';
import { TreatmentRecord } from '../entities/TreatmentRecord';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, notFoundResponse } from '../utils/response';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const {
      page = '1',
      pageSize = '20',
      keyword = '',
      gender,
      isActive,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const patientRepo = AppDataSource.getRepository(Patient);
    const query = patientRepo.createQueryBuilder('patient');

    if (keyword) {
      query.where('patient.name LIKE :keyword OR patient.phone LIKE :keyword', {
        keyword: `%${keyword}%`
      });
    }

    if (gender) {
      query.andWhere('patient.gender = :gender', { gender });
    }

    if (isActive !== undefined) {
      query.andWhere('patient.isActive = :isActive', { isActive: isActive === 'true' });
    }

    if (startDate) {
      query.andWhere('patient.createdAt >= :startDate', { startDate: new Date(startDate as string) });
    }

    if (endDate) {
      query.andWhere('patient.createdAt <= :endDate', { endDate: new Date(endDate as string) });
    }

    const validSortFields = ['name', 'age', 'phone', 'createdAt', 'lastVisitDate'];
    const orderField = validSortFields.includes(sortBy as string) ? sortBy : 'createdAt';
    const orderDir = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    query.orderBy(`patient.${orderField}`, orderDir);

    const [patients, total] = await query
      .skip((+page - 1) * +pageSize)
      .take(+pageSize)
      .getManyAndCount();

    return successResponse(res, patients, '查询成功', {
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
    const patientRepo = AppDataSource.getRepository(Patient);

    const patient = await patientRepo.findOne({
      where: { id },
      relations: ['medicalRecords', 'treatmentRecords', 'treatmentRecords.doctor']
    });

    if (!patient) {
      return notFoundResponse(res, '患者不存在');
    }

    return successResponse(res, patient);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { 
      name, 
      age, 
      gender, 
      phone, 
      allergy, 
      chiefComplaint, 
      address,
      isActive,
      medicalRecord
    } = req.body;

    if (!name || !age || !phone || !chiefComplaint) {
      return errorResponse(res, '请填写必填字段');
    }

    if (age < 0 || age > 150) {
      return errorResponse(res, '年龄无效');
    }

    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return errorResponse(res, '手机号格式不正确');
    }

    const patientRepo = AppDataSource.getRepository(Patient);
    const existingPatient = await patientRepo.findOne({ where: { phone } });

    if (existingPatient) {
      return errorResponse(res, '该手机号已注册');
    }

    const patient = patientRepo.create({
      name,
      age: Number(age),
      gender,
      phone,
      allergy,
      chiefComplaint,
      address,
      isActive: isActive !== undefined ? isActive : true
    });

    await patientRepo.save(patient);

    if (medicalRecord && (medicalRecord.diagnosis || medicalRecord.examination || medicalRecord.treatmentPlan)) {
      const recordRepo = AppDataSource.getRepository(MedicalRecord);
      const record = recordRepo.create({
        patientId: patient.id,
        doctorId: req.user!.id,
        diagnosis: medicalRecord.diagnosis || '',
        examination: medicalRecord.examination || '',
        treatmentPlan: medicalRecord.treatmentPlan || '',
        notes: medicalRecord.notes || ''
      });
      await recordRepo.save(record);

      patient.lastVisitDate = new Date();
      await patientRepo.save(patient);

      const savedPatient = await patientRepo.findOne({
        where: { id: patient.id },
        relations: ['medicalRecords']
      });

      return successResponse(res, savedPatient, '患者及初诊病历创建成功');
    }

    return successResponse(res, patient, '患者创建成功');
  } catch (error) {
    return errorResponse(res, '创建失败: ' + (error as Error).message);
  }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, age, gender, phone, allergy, chiefComplaint, address, isActive } = req.body;

    const patientRepo = AppDataSource.getRepository(Patient);
    const patient = await patientRepo.findOne({ where: { id } });

    if (!patient) {
      return notFoundResponse(res, '患者不存在');
    }

    if (phone && phone !== patient.phone) {
      if (!/^1[3-9]\d{9}$/.test(phone)) {
        return errorResponse(res, '手机号格式不正确');
      }
      const existingPatient = await patientRepo.findOne({ where: { phone } });
      if (existingPatient) {
        return errorResponse(res, '该手机号已被其他患者使用');
      }
    }

    if (age !== undefined && (age < 0 || age > 150)) {
      return errorResponse(res, '年龄无效');
    }

    Object.assign(patient, {
      name,
      age,
      gender,
      phone,
      allergy,
      chiefComplaint,
      address,
      isActive
    });

    await patientRepo.save(patient);

    return successResponse(res, patient, '更新成功');
  } catch (error) {
    return errorResponse(res, '更新失败: ' + (error as Error).message);
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const patientRepo = AppDataSource.getRepository(Patient);

    const patient = await patientRepo.findOne({ where: { id } });
    if (!patient) {
      return notFoundResponse(res, '患者不存在');
    }

    await patientRepo.remove(patient);
    return successResponse(res, null, '删除成功');
  } catch (error) {
    return errorResponse(res, '删除失败: ' + (error as Error).message);
  }
});

router.get('/list/all', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const patientRepo = AppDataSource.getRepository(Patient);
    const patients = await patientRepo.find({
      where: { isActive: true },
      select: ['id', 'name', 'phone'],
      order: { name: 'ASC' }
    });

    const result = patients.map(p => ({
      value: p.id,
      label: `${p.name} - ${p.phone}`
    }));

    return successResponse(res, result);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/:id/timeline', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const patientRepo = AppDataSource.getRepository(Patient);

    const patient = await patientRepo.findOne({ where: { id } });
    if (!patient) {
      return notFoundResponse(res, '患者不存在');
    }

    const recordRepo = AppDataSource.getRepository(MedicalRecord);
    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

    const medicalRecords = await recordRepo.find({
      where: { patientId: id },
      relations: ['doctor'],
      order: { createdAt: 'DESC' }
    });

    const treatments = await treatmentRepo.find({
      where: { patientId: id },
      relations: ['doctor'],
      order: { createdAt: 'DESC' }
    });

    const timeline: any[] = [
      ...medicalRecords.map(r => ({
        id: r.id,
        type: 'medical_record',
        date: r.createdAt,
        title: '初诊/复诊记录',
        doctor: r.doctor?.name,
        data: r
      })),
      ...treatments.map(t => ({
        id: t.id,
        type: 'treatment',
        date: t.createdAt,
        title: '治疗记录',
        doctor: t.doctor?.name,
        data: t
      }))
    ];

    timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return successResponse(res, {
      patient: {
        id: patient.id,
        name: patient.name,
        age: patient.age,
        phone: patient.phone,
        gender: patient.gender
      },
      timeline,
      medicalRecords,
      treatments
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

export const patientRoutes = router;
