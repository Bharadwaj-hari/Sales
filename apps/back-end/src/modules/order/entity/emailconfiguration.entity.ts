// email-configuration.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable } from 'typeorm';
import { UserEntity } from '../../user/user.entity';

@Entity()
export class EmailConfiguration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  action: string; // e.g. "DO_CREATED", "ORDER_APPROVED"

  @ManyToMany(() => UserEntity)
  @JoinTable()
  users: UserEntity[];
}
