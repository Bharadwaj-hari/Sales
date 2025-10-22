// level.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { EmailConfiguration } from '../entity/emailconfiguration.entity';
import { UserEntity } from '../../user/user.entity';

@Entity()
export class Level {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string; // e.g. "Level 1", "Level 2"

  @ManyToOne(() => EmailConfiguration, (config) => config.levels)
  emailConfiguration: EmailConfiguration;

  @ManyToMany(() => UserEntity)
  @JoinTable()
  users: UserEntity[];
}
