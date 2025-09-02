import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Quote } from './quote.entity';


@Entity('split_orders')
export class SplitOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  orderNo: string; // could be like "123-1", "123-2" etc.

  @Column()
  productName: string;

  @Column('int')
  quantity: number;

  @Column()
  customer: string;

  @Column({ type: 'date' })
  orderDate: string;

  @Column({ type: 'date' })
  expectedDeliveryDate: string;

  @Column()
  status: string;

  @Column('decimal', { precision: 12, scale: 2 })
  totalOrderValue: number;

  @ManyToOne(() => Quote, (order) => order.splitOrders, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: Quote;

  @Column()
  orderId: string;

  @Column({default: false})
  isApproved: boolean;
}
