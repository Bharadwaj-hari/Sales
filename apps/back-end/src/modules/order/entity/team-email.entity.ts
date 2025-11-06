// team-email.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { EmailConfiguration } from './emailconfiguration.entity';

@Entity()
export class TeamEmail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  teamName: string;

  @Column('simple-array') // stores comma-separated emails
  emails: string[];

  @ManyToOne(() => EmailConfiguration, (config) => config.teamEmails, {
    onDelete: 'CASCADE',
  })
  emailConfiguration: EmailConfiguration;
}
