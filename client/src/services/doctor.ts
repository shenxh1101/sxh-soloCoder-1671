import { get, post, put, del } from './api';
import { Doctor } from '../types';

export interface DoctorListParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  role?: string;
  department?: string;
}

export interface DoctorListResponse {
  list: Doctor[];
  total: number;
  page: number;
  pageSize: number;
}

export const getDoctorList = (params: DoctorListParams = {}) => {
  return get<DoctorListResponse>('/doctors', params);
};

export const getDoctorSelectList = () => {
  return get<{ value: string; label: string; department?: string }[]>('/doctors/list');
};

export const getDoctorDetail = (id: string) => {
  return get<Doctor>(`/doctors/${id}`);
};

export const createDoctor = (data: Partial<Doctor> & { password: string }) => {
  return post<Doctor>('/doctors', data);
};

export const updateDoctor = (id: string, data: Partial<Doctor> & { password?: string }) => {
  return put<Doctor>(`/doctors/${id}`, data);
};

export const deleteDoctor = (id: string) => {
  return del(`/doctors/${id}`);
};
