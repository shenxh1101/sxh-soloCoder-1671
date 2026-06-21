import { Router } from 'express';
import dayjs from 'dayjs';
import { AppDataSource } from '../config/dataSource';
import { Reminder, ReminderStatus } from '../entities/Reminder';
import { authMiddleware, AuthRequest, adminMiddleware } from '../middleware/auth';
import { successResponse, errorResponse, notFoundResponse } from '../utils/response';
import { sendSms } from '../utils/sms';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const {
      page = '1',
      pageSize = '20',
      patientId,
      status,
      startDate,
      endDate,
      scheduledStartDate,
      scheduledEndDate
    } = req.query;

    const reminderRepo = AppDataSource.getRepository(Reminder);
    const query = reminderRepo.createQueryBuilder('reminder')
      .leftJoinAndSelect('reminder.patient', 'patient')
      .leftJoinAndSelect('reminder.treatmentRecord', 'treatmentRecord');

    if (patientId) {
      query.where('reminder.patientId = :patientId', { patientId });
    }

    if (status) {
      query.andWhere('reminder.status = :status', { status });
    }

    if (startDate) {
      query.andWhere('reminder.createdAt >= :startDate', { startDate: new Date(startDate as string) });
    }

    if (endDate) {
      query.andWhere('reminder.createdAt <= :endDate', { endDate: new Date(endDate as string) });
    }

    if (scheduledStartDate) {
      query.andWhere('reminder.scheduledDate >= :scheduledStartDate', { scheduledStartDate: new Date(scheduledStartDate as string) });
    }

    if (scheduledEndDate) {
      query.andWhere('reminder.scheduledDate <= :scheduledEndDate', { scheduledEndDate: new Date(scheduledEndDate as string) });
    }

    query.orderBy('reminder.scheduledDate', 'DESC');

    const [reminders, total] = await query
      .skip((+page - 1) * +pageSize)
      .take(+pageSize)
      .getManyAndCount();

    return successResponse(res, reminders, '查询成功', {
      total,
      page: +page,
      pageSize: +pageSize
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const reminderRepo = AppDataSource.getRepository(Reminder);

    const reminder = await reminderRepo.findOne({
      where: { id },
      relations: ['patient', 'treatmentRecord']
    });

    if (!reminder) {
      return notFoundResponse(res, '提醒记录不存在');
    }

    return successResponse(res, reminder);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.post('/:id/send', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const reminderRepo = AppDataSource.getRepository(Reminder);

    const reminder = await reminderRepo.findOne({
      where: { id },
      relations: ['patient', 'treatmentRecord']
    });

    if (!reminder) {
      return notFoundResponse(res, '提醒记录不存在');
    }

    const result = await sendSms({
      phone: reminder.patient.phone,
      content: reminder.message,
      patientName: reminder.patient.name,
      followUpDate: dayjs(reminder.treatmentRecord.nextFollowUpDate).format('YYYY-MM-DD')
    });

    if (result.success) {
      reminder.status = ReminderStatus.SENT;
      reminder.sentDate = new Date();
      reminder.retryCount += 1;
      await reminderRepo.save(reminder);
      return successResponse(res, { messageId: result.messageId }, '短信发送成功');
    } else {
      reminder.status = ReminderStatus.FAILED;
      reminder.retryCount += 1;
      await reminderRepo.save(reminder);
      return errorResponse(res, '短信发送失败: ' + result.error);
    }
  } catch (error) {
    return errorResponse(res, '发送失败: ' + (error as Error).message);
  }
});

router.post('/send-today', authMiddleware, adminMiddleware, async (req, res) => {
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

    const results = [];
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
          results.push({ id: reminder.id, success: true, patientName: reminder.patient.name });
        } else {
          reminder.status = ReminderStatus.FAILED;
          results.push({ id: reminder.id, success: false, patientName: reminder.patient.name, error: result.error });
        }
        reminder.retryCount += 1;
        await reminderRepo.save(reminder);
      } catch (e) {
        reminder.status = ReminderStatus.FAILED;
        reminder.retryCount += 1;
        await reminderRepo.save(reminder);
        results.push({ id: reminder.id, success: false, patientName: reminder.patient.name, error: (e as Error).message });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    return successResponse(res, {
      total: reminders.length,
      success: successCount,
      failed: failCount,
      results
    }, `今日提醒发送完成，成功${successCount}条，失败${failCount}条`);
  } catch (error) {
    return errorResponse(res, '批量发送失败: ' + (error as Error).message);
  }
});

router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const reminderRepo = AppDataSource.getRepository(Reminder);

    const reminder = await reminderRepo.findOne({ where: { id } });
    if (!reminder) {
      return notFoundResponse(res, '提醒记录不存在');
    }

    await reminderRepo.remove(reminder);
    return successResponse(res, null, '删除成功');
  } catch (error) {
    return errorResponse(res, '删除失败: ' + (error as Error).message);
  }
});

export const reminderRoutes = router;
