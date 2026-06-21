import { get, post, put, del } from './api';
import { Patient, TimelineResponse } from '../types';

export interface PatientListParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  gender?: string;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PatientListResponse {
  list: Patient[];
  total: number;
  page: number;
  pageSize: number;
}

export const getPatientList = (params: PatientListParams = {}) => {
  return get<PatientListResponse>('/patients', params);
};

export const getPatientDetail = (id: string) => {
  return get<Patient>(`/patients/${id}`);
};

export const createPatient = (data: Partial<Patient>) => {
  return post<Patient>('/patients', data);
};

export const updatePatient = (id: string, data: Partial<Patient>) => {
  return put<Patient>(`/patients/${id}`, data);
};

export const deletePatient = (id: string) => {
  return del(`/patients/${id}`);
};

export const getPatientTimeline = (id: string) => {
  return get<TimelineResponse>(`/patients/${id}/timeline`);
};

export const getPatientSelectList = () => {
  return get<{ value: string; label: string }[]>('/patients/list/all');
};
