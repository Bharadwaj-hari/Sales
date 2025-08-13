import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    PrimaryColumn,
    BeforeInsert
} from 'typeorm';
import { ProductRawMaterial } from './productRawMaterial.entity';


@Entity('product')
export class Product {

    @PrimaryColumn()
    id: string;

    @BeforeInsert()
    generateId() {
        const randomPart = () =>
            Math.floor(100 + Math.random() * 900).toString();
        this.id = `PROD${randomPart()}${randomPart()}`;
    }

    @Column()
    productName: string;

    @OneToMany(() => ProductRawMaterial, (prm) => prm.product, { cascade: true })
    rawMaterials: ProductRawMaterial[];

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
