import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entity/product.entity';
import { RawMaterial } from '../rawMaterial/rawMaterial.entity';
import { CreateProductDto } from './dto/createProduct.dto';
import { ProductRawMaterial } from './entity/productRawMaterial.entity';
import { UpdateProductDto } from './dto/updateProduct.dto';
import { raw } from 'express';


@Injectable()
export class ProductService {
    constructor(
        @InjectRepository(Product)
        private readonly productRepo: Repository<Product>,

        @InjectRepository(RawMaterial)
        private readonly rawMaterialRepo: Repository<RawMaterial>,
        @InjectRepository(ProductRawMaterial)
        private readonly productRawMaterialRepo: Repository<ProductRawMaterial>,


    ) { }

    async createNewProduct(dto: CreateProductDto) {

        const product = this.productRepo.create({ productName: dto.productName });
        const savedProduct = await this.productRepo.save(product);

        const productRawMaterials: ProductRawMaterial[] = [];

        for (const item of dto.rawMaterials) {
            const rawMaterial = await this.rawMaterialRepo.findOne({ where: { id: item.materialId } });
            if (!rawMaterial) {
                return { status: false, message: `Raw material reference ${item.materialId} not found` }
            }

            const productRaw = this.productRawMaterialRepo.create({
                product: savedProduct,
                rawMaterial,
                quantity: item.quantity,
            });

            productRawMaterials.push(productRaw);
        }

        await this.productRawMaterialRepo.save(productRawMaterials);

        const results = await this.productRepo.findOne({
            where: { id: savedProduct.id },
            relations: ['rawMaterials', 'rawMaterials.rawMaterial'],
        });
        return { status: true, data: results, message: "Product Created Successfully" }
    }

    async getAllProductsWithMaterials() {
        const products = await this.productRepo.find({
            relations: ['rawMaterials', 'rawMaterials.rawMaterial'],
        });
        console.table(products)
        return { status: true, data: products };
    }
    async updateProduct(data: UpdateProductDto) {

        const product = await this.productRepo.findOne({ where: { id: data.id }, relations: ['rawMaterials'] })
        if (!product) {
            return { status: false, message: "Product not found" }
        }
        product.productName = data.productName
        await this.productRepo.save(product)

        const deleted = await this.productRawMaterialRepo.delete({ product: { id: product.id } })

        for (const rawMaterial of data.rawMaterials) {

            const rmFound = await this.rawMaterialRepo.findOne({ where: { id: rawMaterial.materialId } })
            if (!rmFound) {
                return { status: false, message: `Raw Material ref:${rawMaterial.materialId} not found` }
            }
            const linked = await this.productRawMaterialRepo.create({
                product: product,
                rawMaterial: rmFound,
                quantity: rawMaterial.quantity
            })
            await this.productRawMaterialRepo.save(linked)
        }
        return { status: true, message: "Product updated successfully" }
    }



}

