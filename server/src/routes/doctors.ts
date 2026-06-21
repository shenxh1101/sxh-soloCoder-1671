import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../config/dataSource';
import { Doctor, DoctorRole } from '../entities/Doctor';
import { authMiddleware, AuthRequest, adminMiddleware } from '../middleware/auth';
import { successResponse, errorResponse, notFoundResponse } from '../utils/response';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { page = '1', pageSize = '20', keyword, role, department } = req.query;

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const query = doctorRepo.createQueryBuilder('doctor');

    if (keyword) {
      query.where('doctor.name LIKE :keyword OR doctor.username LIKE :keyword', {
        keyword: `%${keyword}%`
      });
    }

    if (role) {
      query.andWhere('doctor.role = :role', { role });
    }

    if (department) {
      query.andWhere('doctor.department LIKE :department', { department: `%${department}%` });
    }

    query.orderBy('doctor.createdAt', 'DESC');

    const [doctors, total] = await query
      .skip((+page - 1) * +pageSize)
      .take(+pageSize)
      .getManyAndCount();

    const safeDoctors = doctors.map(d => ({
      id: d.id,
      name: d.name,
      username: d.username,
      role: d.role,
      phone: d.phone,
      department: d.department,
      createdAt: d.createdAt
    }));

    return successResponse(res, safeDoctors, '查询成功', {
      total,
      page: +page,
      pageSize: +pageSize
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/list', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const doctorRepo = AppDataSource.getRepository(Doctor);
    const doctors = await doctorRepo.find({
      order: { name: 'ASC' }
    });

    const list = doctors.map(d => ({
      value: d.id,
      label: d.name,
      department: d.department
    }));

    return successResponse(res, list);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const doctorRepo = AppDataSource.getRepository(Doctor);

    const doctor = await doctorRepo.findOne({ where: { id } });
    if (!doctor) {
      return notFoundResponse(res, '医生不存在');
    }

    const { password, ...safeDoctor } = doctor;
    return successResponse(res, safeDoctor);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.post('/', authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, username, password, role = DoctorRole.DOCTOR, phone, department } = req.body;

    if (!name || !username || !password) {
      return errorResponse(res, '请填写必填字段');
    }

    if (password.length < 6) {
      return errorResponse(res, '密码长度不能少于6位');
    }

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const existing = await doctorRepo.findOne({ where: { username } });
    if (existing) {
      return errorResponse(res, '用户名已存在');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const doctor = doctorRepo.create({
      name,
      username,
      password: hashedPassword,
      role,
      phone,
      department
    });

    await doctorRepo.save(doctor);

    const { password: _, ...savedDoctor } = doctor;
    return successResponse(res, savedDoctor, '医生创建成功');
  } catch (error) {
    return errorResponse(res, '创建失败: ' + (error as Error).message);
  }
});

router.put('/:id', authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, password, role, phone, department } = req.body;

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const doctor = await doctorRepo.findOne({ where: { id } });

    if (!doctor) {
      return notFoundResponse(res, '医生不存在');
    }

    if (password && password.length < 6) {
      return errorResponse(res, '密码长度不能少于6位');
    }

    const updateData: Partial<Doctor> = { name, role, phone, department };
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    Object.assign(doctor, updateData);
    await doctorRepo.save(doctor);

    const { password: _, ...safeDoctor } = doctor;
    return successResponse(res, safeDoctor, '更新成功');
  } catch (error) {
    return errorResponse(res, '更新失败: ' + (error as Error).message);
  }
});

router.delete('/:id', authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    if (id === req.user?.id) {
      return errorResponse(res, '不能删除当前登录用户');
    }

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const doctor = await doctorRepo.findOne({ where: { id } });

    if (!doctor) {
      return notFoundResponse(res, '医生不存在');
    }

    if (doctor.role === DoctorRole.ADMIN) {
      const adminCount = await doctorRepo.count({ where: { role: DoctorRole.ADMIN } });
      if (adminCount <= 1) {
        return errorResponse(res, '至少需要保留一个管理员账户');
      }
    }

    await doctorRepo.remove(doctor);
    return successResponse(res, null, '删除成功');
  } catch (error) {
    return errorResponse(res, '删除失败: ' + (error as Error).message);
  }
});

export const doctorRoutes = router;
