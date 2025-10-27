import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity()
export class ProformaInvoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  version: number;

  @Column({ nullable: true })
  splitOrderId: string;

 @Column({ nullable: true })
opportunityId: string;

  @Column('jsonb')
  invoiceData: Record<string, any>;

  @Column()
  pdfPath: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ nullable: true })
  updatedAt: Date;
}