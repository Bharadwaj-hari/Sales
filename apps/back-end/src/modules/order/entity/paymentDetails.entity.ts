import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { OrderSplit } from './sub.order.entity';

@Entity('payment_details')
export class PaymentDetails {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  documentUrl: string; // uploaded file path or URL

  @Column({ type: 'jsonb', nullable: true })
  extractedData: any; // raw extracted JSON from the document

  @Column({ nullable: true })
  paymentMethod: string;

  @Column({ nullable: true })
  paymentTerm: string;

  @ManyToOne(() => OrderSplit, (orderSplit) => orderSplit.paymentDetails, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'order_split_id' })
  orderSplit: OrderSplit;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
