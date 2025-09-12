import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { OrderSplit } from './sub.order.entity';

@Entity()
export class Document {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  fileName: string;

  @Column()
  fileUrl: string;

  @Column()
  mimeType: string;

  @Column('bigint')
  size: number;

  @ManyToOne(() => OrderSplit, (orderSplit) => orderSplit.documents, { onDelete: 'CASCADE' })
  orderSplit: OrderSplit;

  @Column({ nullable: true })
  opportunityId: string;

  @CreateDateColumn()
  uploadedAt: Date;

   @Column()
  userId: String; 

  // document.entity.ts
@Column({ type: 'jsonb', nullable: true })
extractedData?: any;

}
