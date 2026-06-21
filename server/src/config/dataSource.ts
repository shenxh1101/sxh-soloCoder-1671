import 'reflect-metadata';
import { DataSource } from 'typeorm';
import path from 'path';
import { Doctor } from '../entities/Doctor';
import { Patient } from '../entities/Patient';
import { MedicalRecord } from '../entities/MedicalRecord';
import { TreatmentRecord } from '../entities/TreatmentRecord';
import { Reminder } from '../entities/Reminder';

const dbPath = path.join(__dirname, '../../data/clinic.db');

export const AppDataSource = new DataSource({
  type: 'better-sqlite3',
  database: dbPath,
  entities: [Doctor, Patient, MedicalRecord, TreatmentRecord, Reminder],
  synchronize: true,
  logging: false,
  cache: {
    duration: 30000
  }
});

export const connectDB = async () => {
  try {
    await AppDataSource.initialize();
    console.log('Database connected successfully');
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
};
