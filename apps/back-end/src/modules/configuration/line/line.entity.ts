import { BeforeInsert, Column, Entity, ManyToOne, PrimaryColumn, PrimaryGeneratedColumn } from "typeorm";
import { Plant } from "../plant/plant.entity";
import { LineStatus } from "src/config/enum/plant.status.enum";
import { Unit } from "../unit/entity/unit.entity";


@Entity('line')
export class Line {
    @PrimaryColumn()
    id: string;

    @BeforeInsert()
    generateId() {
        const randomPart = () =>
            Math.floor(100 + Math.random() * 900).toString();
        this.id = `LN${randomPart()}${randomPart()}`;
    }

    @Column()
    lineName: string;

    @ManyToOne(() => Plant, plant => plant.lines, { onDelete: 'CASCADE' })
    plant: Plant;

    @Column()
    lineCapacity: string;

    @Column()
    managerName: string;

    @Column({ default: 'Active' })
    status: LineStatus;
    // @Column({ nullable: true })
    // machineType?: string;

    // @Column({ nullable: true })
    // operatorName?: string;

    @Column({ nullable: true })
    sequence?: number;

    @ManyToOne(() => Unit, { eager: true })
    capacityUnit: Unit;

    // @Column({ nullable: true })
    // colorCode?: string;
}