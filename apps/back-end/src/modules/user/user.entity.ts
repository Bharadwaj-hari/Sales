
import { RoleEntity } from 'src/auth/access/entity/role.entity';
import { BeforeInsert, Column, CreateDateColumn, Entity, ManyToOne, PrimaryColumn, UpdateDateColumn } from 'typeorm';

//its base class for both ops and distributor
@Entity('UserEntity')
export class UserEntity {
  constructor() {
    this.active = this.active ?? true;

  }

  @PrimaryColumn()
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  email: string; // User email


  @Column({ type: 'varchar', length: 100 })
  firstName: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  lastName?: string;

  @Column({ default: true })
  active?: boolean; // User status (active/inactive)

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', nullable: true })
  lastLoggedIn: Date;

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'varchar', default: 'admin', length: 255 })
  createdBy: string;

  @UpdateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  modifiedAt: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  modifiedBy: string;

  @ManyToOne(() => RoleEntity, (role) => role.users, { cascade: true })  // Many-to-one relationship with RoleEntity
  role: RoleEntity;

  @BeforeInsert()
  setId() {
    const randomNum = Math.floor(Math.random() * 1000000); // Generates a random whole number
    const timestamp = Date.now();
    
    this.id = this.firstName + '-' + randomNum + '-' + timestamp;
  }
}
