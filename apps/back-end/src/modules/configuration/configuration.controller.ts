import { Body, Controller, Get, Patch, Post } from "@nestjs/common";
import { Public } from "metadata.decorator";
import { RawMaterialService } from "./rawMaterial/rawMaterial.service";
import { CreateRawMaterialDto } from "./rawMaterial/dto/createRawMaterial.dto";
import { CreateProductDto } from "./product/dto/createProduct.dto";
import { ProductService } from "./product/product.service";
import { UpdateProductDto } from "./product/dto/updateProduct.dto";
import { CreatePlantDto } from "./plant/dto/createPlant.dto";
import { PlantService } from "./plant/plant.service";
import { UpdatePlantData } from "./plant/dto/updatePlant.dto";
import { CreateParameterDto } from "./unit/dto/createParameter.dto";
import { UnitService } from "./unit/unit.service";
import { CreateUnitDto } from "./unit/dto/createUnit.dto";
import { CreateLineDto } from "./line/dto/createLine.dto";
import { LineService } from "./line/line.service";
import { UpdateLineDto } from "./line/dto/updateLine.dto";
import { UpdateLineStatusDto } from "./line/dto/updateLineStatus.dto";
import { UpdateActiveUnitDto } from "./unit/dto/updateActiveUnit.dto";


@Public()
@Controller('/configuration')
export class ConfigurationController {

    constructor(
        private readonly rawMaterialService: RawMaterialService,
        private readonly productService: ProductService,
        private readonly plantService: PlantService,
        private readonly unitService: UnitService,
        private readonly lineService: LineService
    ) { }

    @Post('/create-new-raw-material')
    async createNewRawMaterial(@Body() data: CreateRawMaterialDto) {
        return await this.rawMaterialService.createNewRawMaterial(data)
    }

    @Get('/get-raw-materials')
    async getRawMaterials() {
        return await this.rawMaterialService.getRawMaterials()
    }

    @Post('/create-new-product')
    async createNewProduct(@Body() data: CreateProductDto) {
        console.log(data)
        return await this.productService.createNewProduct(data);
    }

    @Get('/get-products')
    async getAllProducts() {
        return await this.productService.getAllProductsWithMaterials();
    }

    @Post('/update-product')
    async updateProduct(@Body() data: UpdateProductDto) {
        return await this.productService.updateProduct(data)
    }

    @Post('/create-new-plant')
    async addPlant(@Body() data: CreatePlantDto) {
        return await this.plantService.createNewPlant(data)
    }

    @Post('/create-line')
    async addLine(@Body() data: CreateLineDto) {
        return await this.lineService.createNewLine(data)
    }

    @Get('/get-plants')
    async getAllPlants() {
        return await this.plantService.getAllPlant();
    }

    @Post('/update-plant')
    async updatePlant(@Body() body: UpdatePlantData) {
        return await this.plantService.updatePlant(body);
    }

    @Post('/create-parameter')
    async createParameter(@Body() body: CreateParameterDto) {
        return await this.unitService.createNewParameter(body)
    }

    @Post('/create-parameter-unit')
    async createNewUnitForParameter(@Body() body: CreateUnitDto) {
        return await this.unitService.createNewUnit(body)
    }

    @Get('/get-parameters')
    async getAllParameters() {
        return await this.unitService.getAllParametersWithUnits()
    }

    @Post('/update-line')
    async updateLine(@Body() data: UpdateLineDto) {
        return await this.lineService.updateLine(data)
    }
    @Post('/update-line-status')
    async updateLineStatus(@Body() data:UpdateLineStatusDto){
        return await this.lineService.updateLineStatus(data)
    }
    @Post('/change-active-unit')
    async changeActvieUnitForParameter(@Body() data:UpdateActiveUnitDto){
        return await this.unitService.changeActiveUnitForParameter(data)
    }

}