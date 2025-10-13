// opportunity.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Account } from './account.entity';
import { Quote } from './quote.entity';

@Entity('opportunities')
export class Opportunity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({nullable:true})
  opportunity_id: string;

  @Column({nullable:true})
  opportunity_owner_id: string;

  @Column({nullable:true})
  salesPersonCode:string;



  @Column()
  opportunity_name: string;

  @ManyToOne(() => Account, account => account.opportunities)
  account: Account;

  @Column({ type: 'date' })
  close_date: Date;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column()
  opportunity_owner: string;

  @Column({ nullable: true })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;

  @OneToMany(() => Quote, quote => quote.opportunity)
  quotes: Quote[];
}