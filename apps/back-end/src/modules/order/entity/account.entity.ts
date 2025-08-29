// account.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Opportunity } from './opportunity.entity';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  account_name: string;

  @Column({ unique: true,nullable:true })
  sap_id: string;
  // Billing Address
  @Column({ nullable: true })
  bill_to_name: string;
  @Column({ type: 'text', nullable: true })
  bill_to_street: string;
  @Column({ nullable: true })
  bill_to_state: string;
  @Column({ nullable: true })
  bill_to_country: string;
  @Column({ nullable: true })
  bill_to_zip: string;

  // Shipping Address
  @Column({ nullable: true })
  ship_to_name: string;
  @Column({ type: 'text', nullable: true })
  ship_to_street: string;
  @Column({ nullable: true })
  ship_to_state: string;
  @Column({ nullable: true })
  ship_to_country: string;
  @Column({ nullable: true })
  ship_to_zip: string;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;

  @OneToMany(() => Opportunity, opportunity => opportunity.account)
  opportunities: Opportunity[];
}