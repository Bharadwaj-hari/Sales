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

@Entity('customers1')
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'customer_id', unique: true })
  customerId: string;

  @Column({ name: 'customer_name' ,nullable:true})
  customerName: string;

  @Column({nullable:true})
  email: string;

  @Column({ name: 'contact_no',nullable:true })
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