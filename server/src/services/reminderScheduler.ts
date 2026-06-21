import cron from 'node-cron';
import dayjs from 'dayjs';
import { AppDataSource } from '../config/dataSource';
import { Reminder, ReminderStatus } from '../entities/Reminder';
import { sendSms } from '../utils/sms';

export const startReminderScheduler = () => {
  console.log('[Scheduler] 复诊提醒定时任务已启动，每天上午9:00执行');

  cron.schedule('0 9 * * *', async () => {
    console.log('[Scheduler] 开始执行今日复诊提醒发送任务');
    await sendScheduledReminders();
  }, {
    timezone: 'Asia/Shanghai'
  });
};

export const sendScheduledReminders = async () => {
  try {
    const reminderRepo = AppDataSource.getRepository(Reminder);
    const today = dayjs().format('YYYY-MM-DD');

    const reminders = await reminderRepo.find({
      where: {
        scheduledDate: new Date(today),
        status: ReminderStatus.PENDING
      },
      relations: ['patient', 'treatmentRecord']
    });

    console.log(`[Scheduler] 找到 ${reminders.length} 条待发送提醒`);

    let successCount = 0;
    let failCount = 0;

    for (const reminder of reminders) {
      try {
        const result = await sendSms({
          phone: reminder.patient.phone,
          content: reminder.message,
          patientName: reminder.patient.name,
          followUpDate: dayjs(reminder.treatmentRecord.nextFollowUpDate).format('YYYY-MM-DD')
        });

        if (result.success) {
          reminder.status = ReminderStatus.SENT;
          reminder.sentDate = new Date();
          successCount++;
          console.log(`[Scheduler] 提醒发送成功: ${reminder.patient.name} - ${reminder.patient.phone}`);
        } else {
          reminder.status = ReminderStatus.FAILED;
          failCount++;
          console.log(`[Scheduler] 提醒发送失败: ${reminder.patient.name} - ${result.error}`);
        }
        reminder.retryCount += 1;
        await reminderRepo.save(reminder);
      } catch (e) {
        reminder.status = ReminderStatus.FAILED;
        reminder.retryCount += 1;
        await reminderRepo.save(reminder);
        failCount++;
        console.error(`[Scheduler] 提醒发送异常: ${reminder.patient.name}`, e);
      }
    }

    console.log(`[Scheduler] 提醒发送任务完成，成功: ${successCount}，失败: ${failCount}`);
    return { total: reminders.length, success: successCount, failed: failCount };
  } catch (error) {
    console.error('[Scheduler] 提醒发送任务异常:', error);
    throw error;
  }
};
