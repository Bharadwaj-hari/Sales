import { Entity, PrimaryGeneratedColumn,  PrimaryColumn,Column, CreateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { Quote } from './quote.entity';
import { Approval } from './approval.entity';
import { PaymentDetails } from './paymentDetails.entity';
import { Document } from './document.entity';
import {DispatchOrder} from '../entity/dispatch-order.entity';


@Entity()
export class OrderSplit {
  @PrimaryColumn({ type: 'varchar' })
  id: string; // <-- string type

  @ManyToOne(() => Quote, quote => quote.splitOrders)
  originalOrder: Quote;

  @Column()
  shipFrom: string;

  @Column()
  shipTo: string;

  @Column()
  billTo: string;

  @Column({ nullable: true })
incotermsClassification: string;


  @Column({ nullable: true })
orderDate: string;


  @Column()
  paymentTerm: string;

  @Column({ type: 'jsonb', nullable: true }) 
  materials: Record<string, any>;

  @Column({ type: 'int', nullable: true })
  quantity?: number;

  @Column('decimal', { default: 0 })
  pricePerWp: number;

  @Column('decimal', { default: 0 })
  totalValue: number;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: true })
  comments: string;

  @OneToMany(() => PaymentDetails, paymentDetails => paymentDetails.orderSplit, { cascade: true })
  paymentDetails: PaymentDetails[];

  @OneToMany(() => Document, document => document.orderSplit, { cascade: true })
  documents: Document[];

  @Column({ nullable: true })
  soNumber:string;

  @Column({ default: false })
isDoCreated: boolean;


  // src/entity/sub.order.entity.ts
@Column({ type: 'date', nullable: true })
requestedDeliveryDate?: string;

 @Column({ type: 'varchar', length: 255, nullable: true })
  salesPerson?: string;

  @Column({ type: 'jsonb', nullable: true })
  accountInfo?: any; 

   @OneToMany(() => Approval, approval => approval.salesOrder)
  approvals: Approval[];

  @OneToMany(() => DispatchOrder, (doEntity) => doEntity.orderSplit, { cascade: true })
dispatchOrders: DispatchOrder[];

  @Column({ default: false })
  PDIRequested: boolean;

  // NEW: Add PDI request date
  @Column({ type: 'timestamp', nullable: true })
  PDIRequestedAt: Date;

  // NEW: Add PDI requested by
  @Column({ type: 'varchar', nullable: true })
  PDIRequestedBy: string;

    @Column({ default: false })
  MDCCRequestSent: boolean; 

  @Column({ type: 'varchar', nullable: true })
  MDCCCertificatePath: string; 

  @Column({ type: 'timestamp', nullable: true })
  MDCCRequestSentAt: Date;

  @Column({ type: 'varchar', nullable: true })
  MDCCRequestedBy: string;

}
