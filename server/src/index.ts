import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { connectDB } from './config/dataSource';
import { authRoutes } from './routes/auth';
import { patientRoutes } from './routes/patients';
import { medicalRecordRoutes } from './routes/medicalRecords';
import { treatmentRoutes } from './routes/treatments';
import { reminderRoutes } from './routes/reminders';
import { statisticsRoutes } from './routes/statistics';
import { doctorRoutes } from './routes/doctors';
import { startReminderScheduler } from './services/reminderScheduler';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Dental Clinic PMS API is running',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/medical-records', medicalRecordRoutes);
app.use('/api/treatments', treatmentRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/doctors', doctorRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found'
  });
});

const startServer = async () => {
  try {
    await connectDB();

    startReminderScheduler();

    app.listen(config.port, () => {
      console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   口腔诊所患者管理系统 API 服务已启动                        ║
║                                                              ║
║   服务地址: http://localhost:${config.port}                      ║
║   API 前缀: /api                                             ║
║                                                              ║
║   默认账户: admin / admin123                                 ║
║   医生账户: doctor1 / doctor123                              ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('服务器启动失败:', error);
    process.exit(1);
  }
};

startServer();
