import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { TreatmentRecord } from './TreatmentRecord';

export enum DoctorRole {
  ADMIN = 'admin',
  DOCTOR = 'doctor'
}

@Entity()
export class Doctor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  username: string;

  @Column()
  password: string;

  @Column({
    type: 'simple-enum',
    enum: DoctorRole,
    default: DoctorRole.DOCTOR
  })
  role: DoctorRole;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  department: string;

  @OneToMany(() => TreatmentRecord, record => record.doctor)
  treatmentRecords: TreatmentRecord[];

  @CreateDateColumn()
  createdAt: Date;
}
