

import { Module } from '@nestjs/common';
import { ConfigurationController } from './configuration.controller';
import { RawMaterialService } from './rawMaterial/rawMaterial.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RawMaterial } from './rawMaterial/rawMaterial.entity';
import { ProductService } from './product/product.service';
import { Product } from './product/entity/product.entity';
import { ProductRawMaterial } from './product/entity/productRawMaterial.entity';
import { PlantService } from './plant/plant.service';
import { Plant } from './plant/plant.entity';
import { Line } from './line/line.entity';
import { Parameter } from './unit/entity/parameter.entity';
import { Unit } from './unit/entity/unit.entity';
import { UnitService } from './unit/unit.service';
import { LineService } from './line/line.service';


@Module({
    imports: [
        TypeOrmModule.forFeature([RawMaterial,Product,ProductRawMaterial,Plant,Line,Parameter,Unit])
    ],
    controllers: [ConfigurationController],
    providers: [RawMaterialService,ProductService,PlantService,UnitService,LineService],
})
export class ConfigurationModule { }