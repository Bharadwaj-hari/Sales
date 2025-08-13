import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, PrimaryColumn, BeforeInsert } from 'typeorm';
import { Parameter } from './parameter.entity';

@Entity('unit')
export class Unit {
    @PrimaryColumn()
    id: string;

    @BeforeInsert()
    generateId() {
        const randomPart = () =>
            Math.floor(100 + Math.random() * 900).toString();
        this.id = `UT${randomPart()}${randomPart()}`;
    }

    @Column()
    unitName: string;

    @ManyToOne(() => Parameter, (parameter) => parameter.units, { onDelete: 'CASCADE' })
    parameter: Parameter;

    @Column()
    status:boolean
}
