import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import {UserEntity} from "../../user/user.entity"

@Entity('activities')
export class Activity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  activityUserId: string;  

  @Column()
  activityName: string;     

  @CreateDateColumn({ type: 'timestamptz' })
  dateTime: Date;          

  @Column({ nullable: true })
  comment: string;

  @Column()
  relationId: string;       // plain string: orderId OR subOrderId

  @ManyToOne(() => UserEntity, { eager: true })
  user: UserEntity;
}
