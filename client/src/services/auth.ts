import { post, get } from './api';
import { User } from '../types';

export interface LoginParams {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export const login = (params: LoginParams) => {
  return post<LoginResponse>('/auth/login', params);
};

export const logout = () => {
  return post('/auth/logout');
};

export const getProfile = () => {
  return get<User>('/auth/profile');
};
