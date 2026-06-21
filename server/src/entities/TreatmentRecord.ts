import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Patient } from './Patient';
import { Doctor } from './Doctor';
import { MedicalRecord } from './MedicalRecord';

export enum TreatmentType {
  CLEANING = 'cleaning',
  FILLING = 'filling',
  ROOT_CANAL = 'root_canal',
  IMPLANT = 'implant',
  EXTRACTION = 'extraction',
  ORTHODONTICS = 'orthodontics',
  PROSTHODONTICS = 'prosthodontics',
  OTHER = 'other'
}

@Entity()
export class TreatmentRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  patientId: string;

  @ManyToOne(() => Patient, patient => patient.treatmentRecords)
  @JoinColumn({ name: 'patientId' })
  patient: Patient;

  @Column()
  doctorId: string;

  @ManyToOne(() => Doctor, doctor => doctor.treatmentRecords)
  @JoinColumn({ name: 'doctorId' })
  doctor: Doctor;

  @Column({ nullable: true })
  medicalRecordId: string;

  @ManyToOne(() => MedicalRecord, record => record.treatments)
  @JoinColumn({ name: 'medicalRecordId' })
  medicalRecord: MedicalRecord;

  @Column({
    type: 'simple-enum',
    enum: TreatmentType
  })
  treatmentType: TreatmentType;

  @Column()
  toothPosition: string;

  @Column('decimal', { precision: 10, scale: 2 })
  cost: number;

  @Column('text', { nullable: true })
  description: string;

  @Column({ type: 'date', nullable: true })
  nextFollowUpDate: Date | null;

  @Column({ default: false })
  followUpReminderSent: boolean;

  @Column('text', { nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;
}
