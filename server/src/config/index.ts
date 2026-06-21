export const config = {
  port: process.env.PORT || 3001,
  jwtSecret: process.env.JWT_SECRET || 'dental-clinic-pms-secret-key-2024',
  jwtExpiresIn: '24h',
  reminderDaysBefore: 3,
  sms: {
    provider: 'mock',
    apiKey: process.env.SMS_API_KEY || '',
    templateId: process.env.SMS_TEMPLATE_ID || ''
  }
};

export const TREATMENT_TYPE_NAMES: Record<string, string> = {
  cleaning: '洗牙',
  filling: '补牙',
  root_canal: '根管治疗',
  implant: '种植牙',
  extraction: '拔牙',
  orthodontics: '正畸治疗',
  prosthodontics: '修复治疗',
  other: '其他'
};

export const TREATMENT_TYPE_COLORS: Record<string, string> = {
  cleaning: '#52c41a',
  filling: '#1890ff',
  root_canal: '#722ed1',
  implant: '#eb2f96',
  extraction: '#f5222d',
  orthodontics: '#fa8c16',
  prosthodontics: '#faad14',
  other: '#8c8c8c'
};
