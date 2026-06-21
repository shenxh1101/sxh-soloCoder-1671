import { config } from '../config';

export interface SmsMessage {
  phone: string;
  content: string;
  patientName: string;
  followUpDate: string;
}

export interface SmsSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export const sendSms = async (message: SmsMessage): Promise<SmsSendResult> => {
  console.log(`[SMS] 发送短信到 ${message.phone}:`);
  console.log(`[SMS] 内容: ${message.content}`);
  
  if (config.sms.provider === 'mock') {
    await new Promise(resolve => setTimeout(resolve, 500));
    return {
      success: true,
      messageId: `mock_${Date.now()}`
    };
  }
  
  return {
    success: false,
    error: '短信服务未配置'
  };
};

export const generateReminderMessage = (patientName: string, followUpDate: string, clinicName: string = 'XX口腔诊所'): string => {
  return `【${clinicName}】尊敬的${patientName}您好，您的复诊日期是${followUpDate}，请按时就诊。如有疑问请致电咨询。退订回T`;
};
