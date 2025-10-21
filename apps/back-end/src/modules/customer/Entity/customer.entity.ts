// src/customers/entities/customer.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, BSON } from 'typeorm';

export enum CustomerStatus {
  SENT = 'sent',
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  DECLINED = 'declined',
  PENDING = 'pending',
  DRAFT='draft'
}

@Entity('customers')
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'customer_id', unique: true })
  customerId: string;

  @Column({ name: 'customer_name' })
  customerName: string;

  @Column()
  email: string;

  @Column({ name: 'contact_no' })
  contactNo: string;

  @Column({
    type: 'enum',
    enum: CustomerStatus,
    default: CustomerStatus.PENDING
  })
  status: CustomerStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({type: 'json', name: 'metadata' ,nullable: true,
    default: {} })
  metadata: Record<string,any>;
}