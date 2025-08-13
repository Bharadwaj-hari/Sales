import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Line } from "../line/line.entity";
import { Repository } from "typeorm";
import { CreatePlantDto } from "./dto/createPlant.dto";
import { Plant } from "./plant.entity";
import { UpdatePlantData } from "./dto/updatePlant.dto";
import { CreateLineDto } from "../line/dto/createLine.dto";


@Injectable()
export class PlantService {

    constructor(
        @InjectRepository(Line)
        private readonly lineRepo: Repository<Line>,
        @InjectRepository(Plant)
        private readonly plantRepo: Repository<Plant>

    ) { }

    async createNewPlant(data: CreatePlantDto) {
        try {
            const plant = this.plantRepo.create(data);
            await this.plantRepo.save(plant);
            return { status: true, message: "Plant created successfully" };
        } catch (error) {
            return { status: false, message: error.message };
        }
    }

    async getAllPlant() {
        return await this.plantRepo.find({ relations: ['lines', 'lines.capacityUnit'] });
    }


    async updatePlant(payload: UpdatePlantData) {
        const { id, data: updateData } = payload;

        const existing = await this.plantRepo.findOne({ where: { id } });
        if (!existing) {
            // throw new NotFoundException(`Plant with ID "${id}" not found`);
        }

        await this.plantRepo.update(id, updateData);
        return this.plantRepo.findOne({ where: { id }, relations: ['lines'] });
    }

    async createNewLine(data: CreateLineDto) {
        try {
            const line = this.lineRepo.create(data);
            await this.lineRepo.save(line);
            return { status: true, message: "Line created successfully", data: line };
        } catch (error) {
            return { status: false, message: error.message };
        }
    }
}



