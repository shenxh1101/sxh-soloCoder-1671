import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Patient } from './Patient';
import { TreatmentRecord } from './TreatmentRecord';

export enum ReminderStatus {
  PENDING = 'pending',
  SENT = 'sent',
  FAILED = 'failed'
}

@Entity()
export class Reminder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  patientId: string;

  @ManyToOne(() => Patient)
  @JoinColumn({ name: 'patientId' })
  patient: Patient;

  @Column()
  treatmentRecordId: string;

  @ManyToOne(() => TreatmentRecord)
  @JoinColumn({ name: 'treatmentRecordId' })
  treatmentRecord: TreatmentRecord;

  @Column({ type: 'date' })
  scheduledDate: Date;

  @Column({ type: 'date', nullable: true })
  sentDate: Date;

  @Column({
    type: 'simple-enum',
    enum: ReminderStatus,
    default: ReminderStatus.PENDING
  })
  status: ReminderStatus;

  @Column('text')
  message: string;

  @Column({ default: 0 })
  retryCount: number;

  @CreateDateColumn()
  createdAt: Date;
}
