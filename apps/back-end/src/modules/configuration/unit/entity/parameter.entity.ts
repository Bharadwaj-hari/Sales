import { Entity, PrimaryGeneratedColumn, Column, OneToMany, PrimaryColumn, BeforeInsert } from 'typeorm';
import { Unit } from './unit.entity';

@Entity('parameter')
export class Parameter {
    @PrimaryColumn()
    id: string;

    @BeforeInsert()
    generateId() {
        const randomPart = () =>
            Math.floor(100 + Math.random() * 900).toString();
        this.id = `PT${randomPart()}${randomPart()}`;
    }

    @Column({ unique: true })
    parameterName: string;

    @OneToMany(() => Unit, (unit) => unit.parameter, { cascade: true })
    units: Unit[];
}