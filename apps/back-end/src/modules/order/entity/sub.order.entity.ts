import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { Quote } from './quote.entity';
import { Approval } from './approval.entity';
import { PaymentDetails } from './paymentDetails.entity';
import { Document } from './document.entity';


@Entity()
export class OrderSplit {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Quote, Quote => Quote.splitOrders)
  originalOrder: Quote;

  @Column()
  shipFrom: string;

  @Column()
  shipTo: string;

  @Column()
  billTo: string;

  @Column()
  paymentTerm: string;

  @Column()
  materialCode: string;

  @Column('decimal')
  quantity: number;

  @Column('decimal')
  pricePerWp: number;

  @Column('decimal')
  totalValue: number;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ default: true })
  isActive: boolean;

  @Column({default:true})
  comments:string;

   @OneToMany(() => PaymentDetails, (paymentDetails) => paymentDetails.orderSplit, {
    cascade: true,
  })
  paymentDetails: PaymentDetails[];

  @OneToMany(() => Document, (document) => document.orderSplit, { cascade: true })
documents: Document[];

}