import { Entity, PrimaryGeneratedColumn, ManyToOne, Column } from 'typeorm';
import { Product } from './product.entity';
import { RawMaterial } from '../../rawMaterial/rawMaterial.entity';

@Entity('product_raw_material')
export class ProductRawMaterial {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => Product, product => product.rawMaterials, { onDelete: 'CASCADE' })
    product: Product;

    @ManyToOne(() => RawMaterial, (rawMaterial) => rawMaterial.products, { eager: true })
    rawMaterial: RawMaterial;

    @Column('float')
    quantity: number;
}