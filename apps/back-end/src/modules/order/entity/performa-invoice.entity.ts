import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class ProformaInvoice {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column('decimal', { precision: 5, scale: 1, default: 1.0 })
  version: number;

  @Column({ nullable: true })
  splitOrderId: string;

  @Column({ nullable: true })
  opportunityId: string;

  @Column('jsonb')
  invoiceData: Record<string, any>;

  @Column()
  pdfPath: string;

  @Column({ nullable: true })
  createdBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ nullable: true })
  updatedAt: Date;
}
