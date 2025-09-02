import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';

@Entity('approvals')
export class Approval {
  @PrimaryGeneratedColumn('uuid')
  requestId: string;

  @Column({ type: 'varchar', length: 100 })
  requestType: string;

  @JoinColumn({ name: 'requestedBy' })
  requestedBy: string;

  @Column({ type: 'varchar', length: 50, default: 'Pending' })
  status: string;

  @JoinColumn({ name: 'salesOrderId' })
  salesOrder: string | null;
}