// email-configuration.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
} from 'typeorm';
import { Level } from '../entity/level.entity';

@Entity()
export class EmailConfiguration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  action: string;

  @OneToMany(() => Level, (level) => level.emailConfiguration, {
  cascade: true,
  orphanedRowAction: 'delete', // <-- automatically deletes removed levels
})
levels: Level[];

}
