
import { Column, Entity, ManyToMany, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

@Entity('Otp')
export class OtpEntity {
    @PrimaryGeneratedColumn() id:string;

    @Column()
    email:string;

    @Column()
    otp:number;

    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    createdAt: Date;
}
