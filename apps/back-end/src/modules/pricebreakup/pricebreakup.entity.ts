// src/modules/price-breakup/entities/price-breakup.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne, JoinColumn } from 'typeorm';

@Entity('price_breakups')
export class PriceBreakup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  salesOrderNumber: string;

  @Column()
  customerName: string;

  @Column()
  productModule: string;

  @Column({ nullable: true })
pricePerWp: string;


  @Column('float')
  moduleInsurance: number;

  @Column('float')
  interestOnPaymentTerms: number;

  @Column('float')
  freight: number;

  @Column('float')
  hedgingCost: number;

  @Column('float')
  workingCapitalCost: number;

  @Column('float')
  spares: number;

  @Column('float')
  contingency: number;

  @Column('float')
  totalAllocatedCost: number;

  @Column()
  createdBy: string;

  @Column('jsonb', { nullable: true })
  data: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
