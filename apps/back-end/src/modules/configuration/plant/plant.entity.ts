import { BeforeInsert, Column, Entity, ManyToOne, OneToMany, PrimaryColumn, PrimaryGeneratedColumn } from "typeorm";
import { Line } from "../line/line.entity";
import { PlantStatus } from "src/config/enum/plant.status.enum";

@Entity('plant')
export class Plant {

    @PrimaryColumn()
    id: string;

    @BeforeInsert()
    generateId() {
        const randomPart = () =>
            Math.floor(100 + Math.random() * 900).toString();
        this.id = `PT${randomPart()}${randomPart()}`;
    }

    @Column({ nullable:true})
    plantCode: string;


    @Column()
    plantName: string;

    @Column()
    workingHours: string;

    @Column({ default: 'active' })
    status: PlantStatus;

    @Column({ nullable: true })
    plantManager: string;

    @Column({ nullable: true })
    contactNumber: string;

    @OneToMany(() => Line, line => line.plant, { cascade: true })
    lines: Line[];
}