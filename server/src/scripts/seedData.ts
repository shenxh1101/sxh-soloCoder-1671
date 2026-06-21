import 'reflect-metadata';
import { connectDB, AppDataSource } from '../config/dataSource';
import { Patient, Gender } from '../entities/Patient';
import { Doctor } from '../entities/Doctor';
import { MedicalRecord } from '../entities/MedicalRecord';
import { TreatmentRecord, TreatmentType } from '../entities/TreatmentRecord';
import dayjs from 'dayjs';

const seedData = async () => {
  await connectDB();

  const patientRepo = AppDataSource.getRepository(Patient);
  const doctorRepo = AppDataSource.getRepository(Doctor);
  const recordRepo = AppDataSource.getRepository(MedicalRecord);
  const treatmentRepo = AppDataSource.getRepository(TreatmentRecord);

  const doctors = await doctorRepo.find();
  const doctor1 = doctors.find(d => d.username === 'doctor1') || doctors[0];

  const patientData = [
    { name: '张三', age: 35, gender: Gender.MALE, phone: '13900000001', allergy: '青霉素过敏', chiefComplaint: '右上后牙疼痛3天' },
    { name: '李四', age: 28, gender: Gender.FEMALE, phone: '13900000002', allergy: '无', chiefComplaint: '牙齿发黄，希望美白' },
    { name: '王五', age: 45, gender: Gender.MALE, phone: '13900000003', allergy: '无', chiefComplaint: '牙齿松动，咬合疼痛' },
    { name: '赵六', age: 12, gender: Gender.MALE, phone: '13900000004', allergy: '无', chiefComplaint: '牙齿不齐，要求矫正' },
    { name: '孙七', age: 62, gender: Gender.FEMALE, phone: '13900000005', allergy: '磺胺过敏', chiefComplaint: '缺牙，要求镶牙' },
  ];

  for (const p of patientData) {
    const existing = await patientRepo.findOne({ where: { phone: p.phone } });
    if (!existing) {
      const patient = patientRepo.create(p);
      await patientRepo.save(patient);
      console.log(`已创建患者: ${p.name}`);

      const record = recordRepo.create({
        patientId: patient.id,
        doctorId: doctor1.id,
        diagnosis: `${p.chiefComplaint}，初步诊断为${p.name.includes('疼痛') ? '牙髓炎' : '牙周炎'}`,
        examination: '口腔检查见患牙龋坏达牙本质深层，探诊敏感，叩诊(+)，冷热诊(+)',
        treatmentPlan: '建议行根管治疗后冠修复',
        notes: '患者血压正常，无心脏病史'
      });
      await recordRepo.save(record);
      console.log(`  已创建病历`);

      const treatmentTypes = [TreatmentType.CLEANING, TreatmentType.FILLING, TreatmentType.ROOT_CANAL];
      const costs = [200, 500, 1500];
      const teeth = ['16', '26', '36', '46', '11', '21'];

      for (let i = 0; i < 2; i++) {
        const treatment = treatmentRepo.create({
          patientId: patient.id,
          doctorId: doctor1.id,
          medicalRecordId: record.id,
          treatmentType: treatmentTypes[i % treatmentTypes.length],
          toothPosition: teeth[i % teeth.length],
          cost: costs[i % costs.length],
          description: `${treatmentTypes[i % treatmentTypes.length]}治疗`,
          nextFollowUpDate: dayjs().add(i + 7, 'day').toDate(),
          notes: `治疗顺利，患者无不适`
        });
        await treatmentRepo.save(treatment);
        console.log(`  已创建治疗记录 ${i + 1}`);
      }

      patient.lastVisitDate = new Date();
      patient.isActive = true;
      await patientRepo.save(patient);
    }
  }

  console.log('测试数据填充完成');
  process.exit(0);
};

seedData().catch(error => {
  console.error('数据填充失败:', error);
  process.exit(1);
});
