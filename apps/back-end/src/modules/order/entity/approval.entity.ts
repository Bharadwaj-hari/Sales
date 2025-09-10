// approval.entity.ts
import { Entity, PrimaryGeneratedColumn,BeforeInsert, PrimaryColumn, Column, ManyToOne, JoinColumn,CreateDateColumn} from 'typeorm';
import { OrderSplit } from './sub.order.entity'; 
import { UserEntity } from 'src/modules/user/user.entity';

@Entity('approvals')
export class Approval {
  @PrimaryColumn()
  requestId: number;

  @Column({ nullable: true })
  orderSplitId: string;

  @Column({ nullable: true })
  opportunityId: string;

  @Column({ type: 'varchar', length: 100 })
  requestType: string;

  @Column({ type: 'varchar', length: 50, default: 'Pending' })
  status: string;

  @ManyToOne(() => OrderSplit, { nullable: true })
  @JoinColumn({ name: 'orderSplitId' }) // FK mapping
  salesOrder: OrderSplit | null;

  @Column({ nullable: true })
  customer: string;

  @Column({ nullable: true })
  orderAmount: string;

  // 👇 Make sure this is numeric or varchar — here we keep varchar but generate digits
  @Column({ nullable: true })
  orderId: string;

  @CreateDateColumn({ type: 'timestamp' })
  requestedDate: Date;

  @Column({ type: 'json', nullable: true })
  details: any;

  @ManyToOne(() => UserEntity, { eager: true }) // eager loads the user automatically
  @JoinColumn({ name: 'requestedBy' })
  requestedBy: UserEntity;

  @BeforeInsert()
  generateIds() {
    // 4-digit random requestId
    this.requestId = Math.floor(1000 + Math.random() * 9000);

    // 4-digit random orderId if not already provided
    if (!this.orderId) {
      this.orderId = String(Math.floor(1000 + Math.random() * 9000));
    }
  }
}
