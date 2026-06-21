import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  total?: number;
  page?: number;
  pageSize?: number;
}

export const successResponse = <T>(
  res: Response,
  data?: T,
  message: string = '操作成功',
  meta?: { total?: number; page?: number; pageSize?: number }
) => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    ...meta
  };
  return res.json(response);
};

export const errorResponse = (
  res: Response,
  error: string,
  statusCode: number = 400
) => {
  const response: ApiResponse = {
    success: false,
    error
  };
  return res.status(statusCode).json(response);
};

export const notFoundResponse = (res: Response, message: string = '资源不存在') => {
  return errorResponse(res, message, 404);
};

export const unauthorizedResponse = (res: Response, message: string = '未授权访问') => {
  return errorResponse(res, message, 401);
};

export const forbiddenResponse = (res: Response, message: string = '权限不足') => {
  return errorResponse(res, message, 403);
};
