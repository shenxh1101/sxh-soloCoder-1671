import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Patient } from './Patient';
import { Doctor } from './Doctor';
import { TreatmentRecord } from './TreatmentRecord';

@Entity()
export class MedicalRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  patientId: string;

  @ManyToOne(() => Patient, patient => patient.medicalRecords)
  @JoinColumn({ name: 'patientId' })
  patient: Patient;

  @Column({ nullable: true })
  doctorId: string;

  @ManyToOne(() => Doctor)
  @JoinColumn({ name: 'doctorId' })
  doctor: Doctor;

  @Column('text')
  diagnosis: string;

  @Column('text', { nullable: true })
  examination: string;

  @Column('text', { nullable: true })
  treatmentPlan: string;

  @Column('text', { nullable: true })
  notes: string;

  @OneToMany(() => TreatmentRecord, record => record.medicalRecord)
  treatments: TreatmentRecord[];

  @CreateDateColumn()
  createdAt: Date;
}
