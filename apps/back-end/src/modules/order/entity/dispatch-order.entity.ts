import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { OrderSplit } from './sub.order.entity';

@Entity('dispatch_order')
export class DispatchOrder {
  @PrimaryGeneratedColumn()
  id: number;

  // DO number if received from SAP
  @Column({ nullable: true })
  dispatchOrderNo: string;

  // Quantity dispatched
  @Column({ type: 'decimal', nullable: true })
  quantity: number;

  // General details / remarks
  @Column({ type: 'jsonb', default: [] })
  details: any[];

  // Creation date
  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  sapCreatedAt: Date;

  // Relation to OrderSplit (each DO belongs to a split order)
  @ManyToOne(() => OrderSplit, (split) => split.dispatchOrders, { onDelete: 'CASCADE' })
  orderSplit: OrderSplit;
}
