import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { TreatmentRecord } from './TreatmentRecord';
import { MedicalRecord } from './MedicalRecord';

export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other'
}

@Entity()
export class Patient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  age: number;

  @Column({
    type: 'simple-enum',
    enum: Gender,
    default: Gender.OTHER
  })
  gender: Gender;

  @Column()
  phone: string;

  @Column({ nullable: true })
  allergy: string;

  @Column('text')
  chiefComplaint: string;

  @Column({ nullable: true })
  address: string;

  @Column({ default: false })
  isActive: boolean;

  @OneToMany(() => MedicalRecord, record => record.patient)
  medicalRecords: MedicalRecord[];

  @OneToMany(() => TreatmentRecord, record => record.patient)
  treatmentRecords: TreatmentRecord[];

  @CreateDateColumn()
  createdAt: Date;

  @Column({ nullable: true })
  lastVisitDate: Date;
}
