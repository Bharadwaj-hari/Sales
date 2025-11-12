// quote.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Opportunity } from './opportunity.entity';
import { QuoteLineItem } from './qoute.line.entity';
import { OrderSplit } from './sub.order.entity';

@Entity('quotes')
export class Quote {
  @PrimaryGeneratedColumn()
  id: number;


  @Column({default:"0"})
  quote_Id: string;
  
  @Column()
  quote_name: string;

  @ManyToOne(() => Opportunity, opportunity => opportunity.quotes)
  opportunity: Opportunity;

  // Basic Info
  @Column({ nullable: true })
  record_type: string;
  @Column({ nullable: true })
  status: string;
  
  // Shipping Terms
  @Column({ nullable: true })
  incoterms: string;
  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  incoterm_cost: number;
  @Column({ nullable: true })
  ship_from: string;
  @Column({ nullable: true })
  ship_to: string;

  // Payment Info
  @Column({ nullable: true })
  payment_term_cost: string;

   @Column({ nullable: true })
  payment_term: string;

  @Column({ nullable: true })
  customer_purchase_order_number: string;

    @Column({ nullable: true })
  purchase_order_date: string;

  // Dates
  @Column({ type: 'date', nullable: true })
  document_date: Date;
  @Column({ type: 'date', nullable: true })
  requested_delivery_date: Date;
  @Column({ type: 'date', nullable: true })
  valid_from: Date;
  @Column({ type: 'date', nullable: true })
  valid_to: Date;

  // Product Info
  @Column({ default: 0 })
  approved_techinfo_count: number;
  @Column({ nullable: true })
  single_packaging: string;
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  total_watt_peak_order: number;
  @Column({ nullable: true })
  module_type: string;
  @Column({ nullable: true })
  order_price_basis: string;

  // Quality Control
  @Column({ nullable: true })
  fg_inspection: string;
  @Column({ nullable: true })
  inline_inspection: string;

  // Tax Information
  @Column({ nullable: true })
  intra_inter_state: string;
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0.00 })
  cgst_percent: number;
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0.00 })
  igst_percent: number;
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0.00 })
  sgst_percent: number;
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0.00 })
  gst_percent: number;
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0.00 })
  tax_applicable: number;

  // Pricing
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  subtotal: number;
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  grand_total: number;
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0.00 })
  discount_percent: number;
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  total_price: number;

  // Company Details
  @Column({ nullable: true })
  order_type: string;
  @Column({ nullable: true })
  sales_organization: string;
  @Column({ nullable: true })
  distribution_channel: string;
  @Column({ nullable: true })
  division: string;
  @Column({ nullable: true })
  plant: string;

  // Production Details
  @Column({ nullable: true })
  production_line_allocation: string;
  @Column({ type: 'date', nullable: true })
  production_start_date: Date;
  @Column({ type: 'date', nullable: true })
  dispatch_date: Date;
  @Column({ type: 'date', nullable: true })
  production_end_date: Date;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;

  @OneToMany(() => QuoteLineItem, lineItem => lineItem.quote)
  lineItems: QuoteLineItem[];


  @OneToMany(() => OrderSplit, (splitOrder) => splitOrder.originalOrder, {
    cascade: true, // allows saving split orders when saving order
    eager: true,   // auto-load split orders when loading orders (optional)
  })
  splitOrders: OrderSplit[];

}