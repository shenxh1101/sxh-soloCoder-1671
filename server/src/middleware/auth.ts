import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AppDataSource } from '../config/dataSource';
import { Doctor, DoctorRole } from '../entities/Doctor';
import { unauthorizedResponse, forbiddenResponse } from '../utils/response';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: DoctorRole;
    name: string;
  };
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse(res, '未提供认证令牌');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwtSecret) as any;

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const doctor = await doctorRepo.findOne({ where: { id: decoded.id } });

    if (!doctor) {
      return unauthorizedResponse(res, '用户不存在');
    }

    req.user = {
      id: doctor.id,
      username: doctor.username,
      role: doctor.role,
      name: doctor.name
    };

    next();
  } catch (error) {
    return unauthorizedResponse(res, '认证令牌无效或已过期');
  }
};

export const adminMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== DoctorRole.ADMIN) {
    return forbiddenResponse(res, '需要管理员权限');
  }
  next();
};

export const generateToken = (doctor: Doctor): string => {
  return jwt.sign(
    {
      id: doctor.id,
      username: doctor.username,
      role: doctor.role,
      name: doctor.name
    },
    config.jwtSecret as string,
    { expiresIn: config.jwtExpiresIn as string }
  );
};
