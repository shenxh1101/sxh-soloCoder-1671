export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  total?: number;
  page?: number;
  pageSize?: number;
}

export interface User {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'doctor';
  phone?: string;
  department?: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  phone: string;
  allergy?: string;
  chiefComplaint: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  lastVisitDate?: string;
  medicalRecords?: MedicalRecord[];
}

export interface Doctor {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'doctor';
  phone?: string;
  department?: string;
  createdAt: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId?: string;
  diagnosis: string;
  examination?: string;
  treatmentPlan?: string;
  notes?: string;
  createdAt: string;
  patient?: Patient;
  doctor?: Doctor;
  treatments?: TreatmentRecord[];
}

export type TreatmentType = 
  | 'cleaning' 
  | 'filling' 
  | 'root_canal' 
  | 'implant' 
  | 'extraction' 
  | 'orthodontics' 
  | 'prosthodontics' 
  | 'other';

export interface TreatmentRecord {
  id: string;
  patientId: string;
  doctorId: string;
  medicalRecordId?: string;
  treatmentType: TreatmentType;
  toothPosition: string;
  cost: number;
  description?: string;
  nextFollowUpDate?: string;
  followUpReminderSent: boolean;
  notes?: string;
  createdAt: string;
  patient?: Patient;
  doctor?: Doctor;
  medicalRecord?: MedicalRecord;
}

export type ReminderStatus = 'pending' | 'sent' | 'failed';

export interface Reminder {
  id: string;
  patientId: string;
  treatmentRecordId: string;
  scheduledDate: string;
  sentDate?: string;
  status: ReminderStatus;
  message: string;
  retryCount: number;
  createdAt: string;
  patient?: Patient;
  treatmentRecord?: TreatmentRecord;
}

export interface TimelineItem {
  id: string;
  type: 'medical_record' | 'treatment';
  date: string;
  title: string;
  doctor?: string;
  data: MedicalRecord | TreatmentRecord;
}

export interface TimelineResponse {
  patient: Patient;
  timeline: TimelineItem[];
  medicalRecords: MedicalRecord[];
  treatments: TreatmentRecord[];
}

export interface OverviewStats {
  month: string;
  totalPatients: number;
  activePatients: number;
  totalTreatments: number;
  totalRevenue: number;
  uniquePatients: number;
  avgRevenuePerPatient: number;
  treatmentTypeStats: {
    type: string;
    name: string;
    count: number;
    revenue: number;
    percentage: string;
    revenuePercentage: string;
  }[];
  reminderStats: {
    sent: number;
    total: number;
    rate: string;
  };
}

export interface DoctorStat {
  doctorId: string;
  doctorName: string;
  department?: string;
  totalTreatments: number;
  totalRevenue: number;
  uniquePatients: number;
  avgRevenuePerPatient: number;
  treatmentTypeBreakdown: {
    type: string;
    name: string;
    count: number;
  }[];
  revisitRate: string;
}

export interface TreatmentTypeStat {
  type: string;
  name: string;
  count: number;
  revenue: number;
  countPercentage: string;
  revenuePercentage: string;
  doctorBreakdown: {
    doctor: string;
    count: number;
  }[];
}

export interface TrendData {
  month: string;
  treatments: number;
  revenue: number;
  patients: number;
}

export const TREATMENT_TYPE_NAMES: Record<TreatmentType, string> = {
  cleaning: '洗牙',
  filling: '补牙',
  root_canal: '根管治疗',
  implant: '种植牙',
  extraction: '拔牙',
  orthodontics: '正畸治疗',
  prosthodontics: '修复治疗',
  other: '其他'
};

export const TREATMENT_TYPE_COLORS: Record<TreatmentType, string> = {
  cleaning: '#52c41a',
  filling: '#1890ff',
  root_canal: '#722ed1',
  implant: '#eb2f96',
  extraction: '#f5222d',
  orthodontics: '#fa8c16',
  prosthodontics: '#faad14',
  other: '#8c8c8c'
};

export const GENDER_NAMES: Record<string, string> = {
  male: '男',
  female: '女',
  other: '未知'
};

export const REMINDER_STATUS_NAMES: Record<ReminderStatus, string> = {
  pending: '待发送',
  sent: '已发送',
  failed: '发送失败'
};

export const REMINDER_STATUS_COLORS: Record<ReminderStatus, string> = {
  pending: '#faad14',
  sent: '#52c41a',
  failed: '#f5222d'
};

export interface FollowUpPatientDetail {
  patientId: string;
  patientName: string;
  patientPhone: string;
  followUpDate: string;
  treatmentType: TreatmentType;
  toothPosition: string;
  cost: number;
}

export interface DoctorFollowUpStat {
  doctorId: string;
  doctorName: string;
  department?: string;
  totalFollowUps: number;
  pendingCount: number;
  pendingPatients: number;
  upcomingCount: number;
  overdueCount: number;
  overduePatients: number;
  completedCount: number;
  completedPatients: number;
  uniquePatients: number;
  completedRate: string;
  details: {
    pending: FollowUpPatientDetail[];
    overdue: FollowUpPatientDetail[];
    completed: FollowUpPatientDetail[];
  };
}

export interface FollowUpStatsResponse {
  month: string;
  stats: DoctorFollowUpStat[];
  summary: {
    totalFollowUps: number;
    totalPending: number;
    totalUpcoming: number;
    totalOverdue: number;
    totalCompleted: number;
    totalUniquePatients: number;
  };
}
