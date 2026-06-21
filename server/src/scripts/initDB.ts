import 'reflect-metadata';
import { connectDB, AppDataSource } from '../config/dataSource';
import { Doctor, DoctorRole } from '../entities/Doctor';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const initDatabase = async () => {
  const dataDir = path.join(__dirname, '../../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  await connectDB();

  const doctorRepo = AppDataSource.getRepository(Doctor);
  const existingAdmin = await doctorRepo.findOne({ where: { username: 'admin' } });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const admin = doctorRepo.create({
      name: '系统管理员',
      username: 'admin',
      password: hashedPassword,
      role: DoctorRole.ADMIN,
      phone: '13800138000',
      department: '管理部'
    });
    await doctorRepo.save(admin);
    console.log('默认管理员账户已创建: admin / admin123');
  } else {
    console.log('管理员账户已存在');
  }

  const doctor1 = await doctorRepo.findOne({ where: { username: 'doctor1' } });
  if (!doctor1) {
    const hashedPassword = await bcrypt.hash('doctor123', 10);
    const doctor = doctorRepo.create({
      name: '张医生',
      username: 'doctor1',
      password: hashedPassword,
      role: DoctorRole.DOCTOR,
      phone: '13800138001',
      department: '口腔科'
    });
    await doctorRepo.save(doctor);
    console.log('测试医生账户已创建: doctor1 / doctor123');
  }

  console.log('数据库初始化完成');
  process.exit(0);
};

initDatabase().catch(error => {
  console.error('数据库初始化失败:', error);
  process.exit(1);
});
