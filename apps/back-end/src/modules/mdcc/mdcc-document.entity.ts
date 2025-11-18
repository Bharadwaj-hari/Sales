import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { MDCCRequest } from '../mdcc/mdcc-request.entity';

@Entity('mdcc_documents')
export class MDCCDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  mdccRequestId: string;

  @Column()
  fileName: string;

  @Column()
  fileType: string;

  @Column()
  fileSize: number;

  @Column()
  folderType: string;

  @Column()
  oneDriveFileId: string;

  @Column()
  shareLink: string;

  @Column()
  uploadedBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => MDCCRequest, request => request.documents)
  mdccRequest: MDCCRequest;
}