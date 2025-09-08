// approval.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { OrderSplit } from './sub.order.entity'; 

@Entity('approvals')
export class Approval {
  @PrimaryGeneratedColumn('uuid')
  requestId: string;

  @Column({ type: 'varchar', length: 100 })
  requestType: string;

  @Column({ type: 'varchar', length: 100 })
  requestedBy: string;

  @Column({ type: 'varchar', length: 50, default: 'Pending' })
  status: string;
  
  @JoinColumn({ name: 'salesOrderId' })
  salesOrder: OrderSplit | null;

}
