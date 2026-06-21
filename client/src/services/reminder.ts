import { get, post, del } from './api';
import { Reminder } from '../types';

export interface ReminderListParams {
  page?: number;
  pageSize?: number;
  patientId?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  scheduledStartDate?: string;
  scheduledEndDate?: string;
}

export interface ReminderListResponse {
  list: Reminder[];
  total: number;
  page: number;
  pageSize: number;
}

export const getReminderList = (params: ReminderListParams = {}) => {
  return get<ReminderListResponse>('/reminders', params);
};

export const getReminderDetail = (id: string) => {
  return get<Reminder>(`/reminders/${id}`);
};

export const sendReminder = (id: string) => {
  return post(`/reminders/${id}/send`);
};

export const sendTodayReminders = () => {
  return post('/reminders/send-today');
};

export const deleteReminder = (id: string) => {
  return del(`/reminders/${id}`);
};
