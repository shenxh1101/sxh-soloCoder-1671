import { Router } from 'express';
import { Between } from 'typeorm';
import dayjs from 'dayjs';
import { AppDataSource } from '../config/dataSource';
import { TreatmentRecord } from '../entities/TreatmentRecord';
import { Patient } from '../entities/Patient';
import { Doctor } from '../entities/Doctor';
import { Reminder, ReminderStatus } from '../entities/Reminder';
import { authMiddleware, AuthRequest, adminMiddleware } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/response';
import { TREATMENT_TYPE_NAMES } from '../config';
import { exportToExcel } from '../utils/excel';

const router = Router();

router.get('/overview', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { month = dayjs().format('YYYY-MM') } = req.query;

    const startDate = dayjs(month as string).startOf('month').toDate();
    const endDate = dayjs(month as string).endOf('month').toDate();

    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);
    const patientRepo = AppDataSource.getRepository(Patient);
    const reminderRepo = AppDataSource.getRepository(Reminder);

    const totalPatients = await patientRepo.count();
    const activePatients = await patientRepo.count({ where: { isActive: true } });

    const monthTreatments = await treatmentRepo
      .createQueryBuilder('t')
      .where('t.createdAt BETWEEN :start AND :end', { start: startDate, end: endDate })
      .getMany();

    const totalRevenue = monthTreatments.reduce((sum, t) => sum + Number(t.cost), 0);
    const totalTreatments = monthTreatments.length;

    const uniquePatientIds = new Set(monthTreatments.map(t => t.patientId));
    const uniquePatients = uniquePatientIds.size;

    const treatmentTypeCount: Record<string, number> = {};
    const treatmentTypeRevenue: Record<string, number> = {};
    monthTreatments.forEach(t => {
      treatmentTypeCount[t.treatmentType] = (treatmentTypeCount[t.treatmentType] || 0) + 1;
      treatmentTypeRevenue[t.treatmentType] = (treatmentTypeRevenue[t.treatmentType] || 0) + Number(t.cost);
    });

    const sentReminders = await reminderRepo.count({
      where: {
        status: ReminderStatus.SENT,
        sentDate: Between(startDate, endDate)
      }
    });

    const totalReminders = await reminderRepo.count({
      where: {
        createdAt: Between(startDate, endDate)
      }
    });

    return successResponse(res, {
      month: month,
      totalPatients,
      activePatients,
      totalTreatments,
      totalRevenue,
      uniquePatients,
      avgRevenuePerPatient: uniquePatients > 0 ? totalRevenue / uniquePatients : 0,
      treatmentTypeStats: Object.entries(treatmentTypeCount).map(([type, count]) => ({
        type,
        name: TREATMENT_TYPE_NAMES[type] || type,
        count,
        revenue: treatmentTypeRevenue[type] || 0,
        percentage: totalTreatments > 0 ? (count / totalTreatments * 100).toFixed(1) + '%' : '0%',
        revenuePercentage: totalRevenue > 0 ? ((treatmentTypeRevenue[type] || 0) / totalRevenue * 100).toFixed(1) + '%' : '0%'
      })),
      reminderStats: {
        sent: sentReminders,
        total: totalReminders,
        rate: totalReminders > 0 ? (sentReminders / totalReminders * 100).toFixed(1) + '%' : '0%'
      }
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/doctors', authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
  try {
    const { month = dayjs().format('YYYY-MM') } = req.query;

    const startDate = dayjs(month as string).startOf('month').toDate();
    const endDate = dayjs(month as string).endOf('month').toDate();

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

    const doctors = await doctorRepo.find();

    const doctorStats = await Promise.all(doctors.map(async doctor => {
      const treatments = await treatmentRepo.find({
        where: {
          doctorId: doctor.id,
          createdAt: Between(startDate, endDate)
        },
        relations: ['patient']
      });

      const totalRevenue = treatments.reduce((sum, t) => sum + Number(t.cost), 0);
      const uniquePatientIds = new Set(treatments.map(t => t.patientId));
      const treatmentTypeCount: Record<string, number> = {};
      treatments.forEach(t => {
        treatmentTypeCount[t.treatmentType] = (treatmentTypeCount[t.treatmentType] || 0) + 1;
      });

      const followUpTreatments = treatments.filter(t => t.nextFollowUpDate);
      const followedUpCount = followUpTreatments.filter(t => {
        const followUpDate = dayjs(t.nextFollowUpDate!);
        return followUpDate.isBefore(endDate);
      }).length;

      const revisitRate = followUpTreatments.length > 0
        ? (followedUpCount / followUpTreatments.length * 100).toFixed(1) + '%'
        : '0%';

      return {
        doctorId: doctor.id,
        doctorName: doctor.name,
        department: doctor.department,
        totalTreatments: treatments.length,
        totalRevenue,
        uniquePatients: uniquePatientIds.size,
        avgRevenuePerPatient: uniquePatientIds.size > 0 ? totalRevenue / uniquePatientIds.size : 0,
        treatmentTypeBreakdown: Object.entries(treatmentTypeCount).map(([type, count]) => ({
          type,
          name: TREATMENT_TYPE_NAMES[type] || type,
          count
        })),
        revisitRate
      };
    }));

    return successResponse(res, {
      month,
      doctors: doctorStats
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/treatments', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { month = dayjs().format('YYYY-MM') } = req.query;

    const startDate = dayjs(month as string).startOf('month').toDate();
    const endDate = dayjs(month as string).endOf('month').toDate();

    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

    const treatments = await treatmentRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.doctor', 'doctor')
      .leftJoinAndSelect('t.patient', 'patient')
      .where('t.createdAt BETWEEN :start AND :end', { start: startDate, end: endDate })
      .getMany();

    const typeStats: Record<string, { count: number; revenue: number; doctors: Record<string, number> }> = {};

    treatments.forEach(t => {
      if (!typeStats[t.treatmentType]) {
        typeStats[t.treatmentType] = { count: 0, revenue: 0, doctors: {} };
      }
      typeStats[t.treatmentType].count += 1;
      typeStats[t.treatmentType].revenue += Number(t.cost);
      typeStats[t.treatmentType].doctors[t.doctor?.name || '未知'] =
        (typeStats[t.treatmentType].doctors[t.doctor?.name || '未知'] || 0) + 1;
    });

    const totalCount = treatments.length;
    const totalRevenue = treatments.reduce((sum, t) => sum + Number(t.cost), 0);

    const result = Object.entries(typeStats).map(([type, stats]) => ({
      type,
      name: TREATMENT_TYPE_NAMES[type] || type,
      count: stats.count,
      revenue: stats.revenue,
      countPercentage: totalCount > 0 ? (stats.count / totalCount * 100).toFixed(1) + '%' : '0%',
      revenuePercentage: totalRevenue > 0 ? (stats.revenue / totalRevenue * 100).toFixed(1) + '%' : '0%',
      doctorBreakdown: Object.entries(stats.doctors).map(([doctor, count]) => ({
        doctor,
        count
      }))
    }));

    result.sort((a, b) => b.revenue - a.revenue);

    return successResponse(res, {
      month,
      totalCount,
      totalRevenue,
      treatmentTypes: result
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/follow-up-stats', authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
  try {
    const { month = dayjs().format('YYYY-MM') } = req.query;

    const monthStart = dayjs(month as string).startOf('month').toDate();
    const monthEnd = dayjs(month as string).endOf('month').toDate();
    const today = dayjs().startOf('day').toDate();
    const todayEnd = dayjs().endOf('day').toDate();

    const doctorRepo = AppDataSource.getRepository(Doctor);
    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

    const doctors = await doctorRepo.find();

    const followUpTreatments = await treatmentRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.doctor', 'doctor')
      .leftJoinAndSelect('t.patient', 'patient')
      .where('t.nextFollowUpDate IS NOT NULL')
      .andWhere('t.nextFollowUpDate BETWEEN :start AND :end', { start: monthStart, end: monthEnd })
      .getMany();

    const allTreatments = await treatmentRepo.find();

    const stats = await Promise.all(doctors.map(async doctor => {
      const doctorTreatments = followUpTreatments.filter(t => t.doctorId === doctor.id);
      
      let pendingCount = 0;
      let upcomingCount = 0;
      let overdueCount = 0;
      let completedCount = 0;
      const patientsWithFollowUp = new Set<string>();
      const overduePatients = new Set<string>();
      const pendingPatients = new Set<string>();
      const completedPatients = new Set<string>();

      const pendingList: any[] = [];
      const overdueList: any[] = [];
      const completedList: any[] = [];

      doctorTreatments.forEach(t => {
        if (!t.nextFollowUpDate || !t.patient) return;
        const followUpDate = dayjs(t.nextFollowUpDate);
        
        patientsWithFollowUp.add(t.patientId);

        const hasFollowUpVisit = allTreatments.some(other => 
          other.patientId === t.patientId &&
          other.id !== t.id &&
          dayjs(other.createdAt).isAfter(followUpDate.subtract(1, 'day'), 'day')
        );

        const patientInfo = {
          patientId: t.patientId,
          patientName: t.patient.name,
          patientPhone: t.patient.phone,
          followUpDate: t.nextFollowUpDate,
          treatmentType: t.treatmentType,
          toothPosition: t.toothPosition,
          cost: t.cost
        };

        if (hasFollowUpVisit) {
          completedCount += 1;
          completedPatients.add(t.patientId);
          completedList.push(patientInfo);
        } else if (followUpDate.isAfter(todayEnd)) {
          pendingCount += 1;
          pendingPatients.add(t.patientId);
          pendingList.push(patientInfo);
          if (followUpDate.diff(today, 'day') <= 7) {
            upcomingCount += 1;
          }
        } else {
          overdueCount += 1;
          overduePatients.add(t.patientId);
          overdueList.push(patientInfo);
        }
      });

      return {
        doctorId: doctor.id,
        doctorName: doctor.name,
        department: doctor.department,
        totalFollowUps: doctorTreatments.length,
        pendingCount,
        pendingPatients: pendingPatients.size,
        upcomingCount,
        overdueCount,
        overduePatients: overduePatients.size,
        completedCount,
        completedPatients: completedPatients.size,
        uniquePatients: patientsWithFollowUp.size,
        completedRate: patientsWithFollowUp.size > 0 
          ? (completedPatients.size / patientsWithFollowUp.size * 100).toFixed(1) + '%' 
          : '0%',
        details: {
          pending: pendingList,
          overdue: overdueList,
          completed: completedList
        }
      };
    }));

    return successResponse(res, {
      month: month as string,
      stats,
      summary: {
        totalFollowUps: stats.reduce((sum, s) => sum + s.totalFollowUps, 0),
        totalPending: stats.reduce((sum, s) => sum + s.pendingCount, 0),
        totalUpcoming: stats.reduce((sum, s) => sum + s.upcomingCount, 0),
        totalOverdue: stats.reduce((sum, s) => sum + s.overdueCount, 0),
        totalCompleted: stats.reduce((sum, s) => sum + s.completedCount, 0),
        totalUniquePatients: stats.reduce((sum, s) => sum + s.uniquePatients, 0)
      }
    });
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

router.get('/export/monthly', authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
  try {
    const { month = dayjs().format('YYYY-MM') } = req.query;

    const startDate = dayjs(month as string).startOf('month').toDate();
    const endDate = dayjs(month as string).endOf('month').toDate();

    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);
    const doctorRepo = AppDataSource.getRepository(Doctor);

    const treatments = await treatmentRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.doctor', 'doctor')
      .leftJoinAndSelect('t.patient', 'patient')
      .where('t.createdAt BETWEEN :start AND :end', { start: startDate, end: endDate })
      .orderBy('t.createdAt', 'DESC')
      .getMany();

    const doctors = await doctorRepo.find();

    const doctorStats = await Promise.all(doctors.map(async doctor => {
      const docTreatments = treatments.filter(t => t.doctorId === doctor.id);
      const totalRevenue = docTreatments.reduce((sum, t) => sum + Number(t.cost), 0);
      const uniquePatients = new Set(docTreatments.map(t => t.patientId)).size;

      return {
        医生姓名: doctor.name,
        科室: doctor.department || '-',
        治疗次数: docTreatments.length,
        接诊人数: uniquePatients,
        总收入: totalRevenue,
        客单价: uniquePatients > 0 ? (totalRevenue / uniquePatients).toFixed(2) : '0'
      };
    }));

    const typeStats: Record<string, { count: number; revenue: number }> = {};
    treatments.forEach(t => {
      if (!typeStats[t.treatmentType]) {
        typeStats[t.treatmentType] = { count: 0, revenue: 0 };
      }
      typeStats[t.treatmentType].count += 1;
      typeStats[t.treatmentType].revenue += Number(t.cost);
    });

    const totalCount = treatments.length;
    const totalRevenue = treatments.reduce((sum, t) => sum + Number(t.cost), 0);

    const typeStatsList = Object.entries(typeStats).map(([type, stats]) => ({
      治疗项目: TREATMENT_TYPE_NAMES[type] || type,
      治疗次数: stats.count,
      占比: totalCount > 0 ? (stats.count / totalCount * 100).toFixed(1) + '%' : '0%',
      总收入: stats.revenue,
      收入占比: totalRevenue > 0 ? (stats.revenue / totalRevenue * 100).toFixed(1) + '%' : '0%'
    }));

    typeStatsList.sort((a, b) => b.总收入 - a.总收入);

    const treatmentList = treatments.map(t => ({
      日期: dayjs(t.createdAt).format('YYYY-MM-DD HH:mm'),
      患者姓名: t.patient?.name || '-',
      联系电话: t.patient?.phone || '-',
      医生: t.doctor?.name || '-',
      治疗项目: TREATMENT_TYPE_NAMES[t.treatmentType] || t.treatmentType,
      牙位: t.toothPosition,
      费用: t.cost,
      复诊日期: t.nextFollowUpDate ? dayjs(t.nextFollowUpDate).format('YYYY-MM-DD') : '-',
      备注: t.notes || '-'
    }));

    await exportToExcel(res, [
      {
        name: '医生业绩统计',
        columns: [
          { header: '医生姓名', key: '医生姓名', width: 12 },
          { header: '科室', key: '科室', width: 12 },
          { header: '治疗次数', key: '治疗次数', width: 10 },
          { header: '接诊人数', key: '接诊人数', width: 10 },
          { header: '总收入', key: '总收入', width: 12, numFmt: '#,##0.00' },
          { header: '客单价', key: '客单价', width: 12, numFmt: '#,##0.00' }
        ],
        data: doctorStats
      },
      {
        name: '治疗项目统计',
        columns: [
          { header: '治疗项目', key: '治疗项目', width: 15 },
          { header: '治疗次数', key: '治疗次数', width: 10 },
          { header: '频次占比', key: '占比', width: 10 },
          { header: '总收入', key: '总收入', width: 12, numFmt: '#,##0.00' },
          { header: '收入占比', key: '收入占比', width: 10 }
        ],
        data: typeStatsList
      },
      {
        name: '治疗明细',
        columns: [
          { header: '日期', key: '日期', width: 18 },
          { header: '患者姓名', key: '患者姓名', width: 12 },
          { header: '联系电话', key: '联系电话', width: 13 },
          { header: '医生', key: '医生', width: 10 },
          { header: '治疗项目', key: '治疗项目', width: 12 },
          { header: '牙位', key: '牙位', width: 8 },
          { header: '费用', key: '费用', width: 10, numFmt: '#,##0.00' },
          { header: '复诊日期', key: '复诊日期', width: 12 },
          { header: '备注', key: '备注', width: 20 }
        ],
        data: treatmentList
      }
    ], `口腔诊所月度经营报表_${month}`);

  } catch (error) {
    return errorResponse(res, '导出失败: ' + (error as Error).message);
  }
});

router.get('/trend', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { months = '6' } = req.query;
    const monthCount = parseInt(months as string) || 6;

    const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

    const trendData = [];
    for (let i = monthCount - 1; i >= 0; i--) {
      const month = dayjs().subtract(i, 'month').format('YYYY-MM');
      const startDate = dayjs(month).startOf('month').toDate();
      const endDate = dayjs(month).endOf('month').toDate();

      const treatments = await treatmentRepo
        .createQueryBuilder('t')
        .where('t.createdAt BETWEEN :start AND :end', { start: startDate, end: endDate })
        .getMany();

      const revenue = treatments.reduce((sum, t) => sum + Number(t.cost), 0);
      const patientCount = new Set(treatments.map(t => t.patientId)).size;

      trendData.push({
        month,
        treatments: treatments.length,
        revenue,
        patients: patientCount
      });
    }

    return successResponse(res, trendData);
  } catch (error) {
    return errorResponse(res, '查询失败: ' + (error as Error).message);
  }
});

export const statisticsRoutes = router;
