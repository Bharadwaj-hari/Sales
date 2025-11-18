import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { MDCCDocument } from './mdcc-document.entity';

@Entity('mdcc_requests')
export class MDCCRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  splitOrderId: string; // Add this field

  @Column()
  customerEmail: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ nullable: true })
  oneDriveFolderId: string;

  @Column({ nullable: true })
  shareLink: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => MDCCDocument, document => document.mdccRequest)
  documents: MDCCDocument[];
}