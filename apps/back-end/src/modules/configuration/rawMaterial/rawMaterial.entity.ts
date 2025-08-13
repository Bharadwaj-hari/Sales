import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, BeforeInsert, PrimaryColumn, ManyToOne } from 'typeorm';
import { Product } from '../product/entity/product.entity';


@Entity('raw_material')
export class RawMaterial {
    @PrimaryColumn()
    id: string;

    @BeforeInsert()
    generateId() {
        const randomPart = () =>
            Math.floor(100 + Math.random() * 900).toString();
        this.id = `RAW${randomPart()}${randomPart()}`;
    }

    @Column()
    materialName: string;

    @Column({ unique: true })
    materialCode: string;

    @Column()
    materialDescription: string;

    @Column()
    materialSourceTime: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => Product, (product) => product.rawMaterials)
    products: Product;
}
