// quote-line-item.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Quote } from './quote.entity';

//this wil be main orders
//from here the splitting will start
@Entity('quote_line_items')
export class QuoteLineItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Quote, quote => quote)
  quote: Quote;

  @Column({nullable:true})
  material_code:string;

  @Column({nullable:true})
  material_description:string;

  @Column({nullable:true})
  wattPeak:string;

//   @ManyToOne(() => Product, product => product.lineItems)
//   product: Product;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  sales_price_per_wp: number;

  @Column({ default: 'Pending' })
  approval_status: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}