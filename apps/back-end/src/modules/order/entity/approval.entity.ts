import {
  Entity,
  PrimaryGeneratedColumn,
  BeforeInsert,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrderSplit } from './sub.order.entity';
import { UserEntity } from 'src/modules/user/user.entity';

@Entity('approvals')
export class Approval {
  @PrimaryGeneratedColumn({ type: 'int' })
  requestId: number;

  @Column({ type: 'varchar', length: 10, nullable: true })
  displayCode: string;

  @Column({ nullable: true })
  orderSplitId: string;

  @Column({ nullable: true })
  opportunityId: string;

  @Column({ type: 'varchar', length: 100 })
  requestType: string;

  @Column({ type: 'varchar', length: 50, default: 'Pending' })
  status: string;

  @ManyToOne(() => OrderSplit, { nullable: true })
  @JoinColumn({ name: 'orderSplitId' })
  salesOrder: OrderSplit | null;

  @Column({ nullable: true })
  customer: string;

  @Column({ nullable: true })
  orderAmount: string;

  @Column({ nullable: true })
  orderId: string;

  // ✅ Use timestamp with timezone for accurate time tracking
  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  requestedDate: Date;

  @Column({ type: 'jsonb', nullable: true })
  details: any;

  @ManyToOne(() => UserEntity, { eager: true })
  @JoinColumn({ name: 'requestedBy' })
  requestedBy: UserEntity;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;

  @BeforeInsert()
  generateDisplayCode() {
    this.displayCode = String(Math.floor(1000 + Math.random() * 9000));
  }
}