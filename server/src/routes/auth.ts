import { Router } from 'express';
import { AppDataSource } from '../config/dataSource';
import { Doctor } from '../entities/Doctor';
import bcrypt from 'bcryptjs';
import { generateToken, authMiddleware, AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '../utils/response';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return errorResponse(res, '用户名和密码不能为空');
    }

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const doctor = await doctorRepo.findOne({ where: { username } });

    if (!doctor) {
      return unauthorizedResponse(res, '用户名或密码错误');
    }

    const isValid = await bcrypt.compare(password, doctor.password);
    if (!isValid) {
      return unauthorizedResponse(res, '用户名或密码错误');
    }

    const token = generateToken(doctor);

    return successResponse(res, {
      token,
      user: {
        id: doctor.id,
        name: doctor.name,
        username: doctor.username,
        role: doctor.role,
        phone: doctor.phone,
        department: doctor.department
      }
    }, '登录成功');
  } catch (error) {
    return errorResponse(res, '登录失败: ' + (error as Error).message);
  }
});

router.post('/logout', authMiddleware, (req, res) => {
  return successResponse(res, null, '退出成功');
});

router.get('/profile', authMiddleware, (req: AuthRequest, res) => {
  return successResponse(res, req.user);
});

export const authRoutes = router;
