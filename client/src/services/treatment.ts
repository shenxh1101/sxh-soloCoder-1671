import { get, post, put, del } from './api';
import { TreatmentRecord, TreatmentType, MedicalRecord } from '../types';

export interface TreatmentListParams {
  page?: number;
  pageSize?: number;
  patientId?: string;
  doctorId?: string;
  treatmentType?: string;
  startDate?: string;
  endDate?: string;
  hasFollowUp?: boolean;
}

export interface TreatmentListResponse {
  list: TreatmentRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export const getTreatmentList = (params: TreatmentListParams = {}) => {
  return get<TreatmentListResponse>('/treatments', params);
};

export const getTreatmentDetail = (id: string) => {
  return get<TreatmentRecord>(`/treatments/${id}`);
};

export const createTreatment = (data: Partial<TreatmentRecord>) => {
  return post<TreatmentRecord>('/treatments', data);
};

export const updateTreatment = (id: string, data: Partial<TreatmentRecord>) => {
  return put<TreatmentRecord>(`/treatments/${id}`, data);
};

export const deleteTreatment = (id: string) => {
  return del(`/treatments/${id}`);
};

export const getTreatmentTypes = () => {
  return get<{ value: string; label: string }[]>('/treatments/types/list');
};

export interface MedicalRecordListParams {
  page?: number;
  pageSize?: number;
  patientId?: string;
  doctorId?: string;
}

export interface MedicalRecordListResponse {
  list: MedicalRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export const getMedicalRecordList = (params: MedicalRecordListParams = {}) => {
  return get<MedicalRecordListResponse>('/medical-records', params);
};

export const getMedicalRecordDetail = (id: string) => {
  return get<MedicalRecord>(`/medical-records/${id}`);
};

export const createMedicalRecord = (data: Partial<MedicalRecord>) => {
  return post<MedicalRecord>('/medical-records', data);
};

export const updateMedicalRecord = (id: string, data: Partial<MedicalRecord>) => {
  return put<MedicalRecord>(`/medical-records/${id}`, data);
};

export const deleteMedicalRecord = (id: string) => {
  return del(`/medical-records/${id}`);
};
