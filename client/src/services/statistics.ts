import { get } from './api';
import { download } from './api';
import { OverviewStats, DoctorStat, TreatmentTypeStat, TrendData, DoctorFollowUpStat, FollowUpStatsResponse } from '../types';

export const getOverviewStats = (month?: string) => {
  return get<OverviewStats>('/statistics/overview', { month });
};

export const getDoctorStats = (month?: string) => {
  return get<{ month: string; doctors: DoctorStat[] }>('/statistics/doctors', { month });
};

export const getTreatmentStats = (month?: string) => {
  return get<{ 
    month: string; 
    totalCount: number; 
    totalRevenue: number;
    treatmentTypes: TreatmentTypeStat[] 
  }>('/statistics/treatments', { month });
};

export const getTrendData = (months?: number) => {
  return get<TrendData[]>('/statistics/trend', { months });
};

export const getFollowUpStats = (month?: string) => {
  return get<FollowUpStatsResponse>('/statistics/follow-up-stats', { month });
};

export const exportMonthlyReport = (month?: string) => {
  const filename = month ? `口腔诊所月度经营报表_${month}.xlsx` : `口腔诊所月度经营报表.xlsx`;
  download('/statistics/export/monthly', filename, { month });
};
