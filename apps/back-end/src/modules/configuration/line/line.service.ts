import { Injectable } from "@nestjs/common";
import { CreateLineDto } from "./dto/createLine.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { Plant } from "../plant/plant.entity";
import { Repository } from "typeorm";
import { Line } from "./line.entity";
import { LineStatus } from "src/config/enum/plant.status.enum";
import { Parameter } from "../unit/entity/parameter.entity";
import { ParameterEnum } from "src/config/enum/unit.enum";
import { UpdateLineDto } from "./dto/updateLine.dto";
import { Unit } from "../unit/entity/unit.entity";
import { UpdateLineStatusDto } from "./dto/updateLineStatus.dto";




@Injectable()
export class LineService {



    constructor(
        @InjectRepository(Plant)
        private readonly plantRepo: Repository<Plant>,
        @InjectRepository(Line)
        private readonly lineRepo: Repository<Line>,
        @InjectRepository(Parameter)
        private readonly parameterRepo: Repository<Parameter>,
        @InjectRepository(Unit)
        private readonly unitRepo: Repository<Unit>

    ) { }

    async createNewLine(dto: CreateLineDto) {
        const { plantId, lineCapacity, managerName } = dto;

        const parameter = await this.parameterRepo.findOne({
            where: { parameterName: ParameterEnum.ASSEMBLY_LINE_CAPACITY },
            relations: ['units'],
        });

        const activeUnit = parameter?.units.find(unit => unit.status === true);

        if (!activeUnit) {
            return {
                status: false,
                message: 'No active unit configured for Line Capacity',
            };
        }

        const plant = await this.plantRepo.findOne({
            where: { id: plantId },
            relations: ['lines'],
        });

        if (!plant) {
            return { status: false, message: 'Plant not found' };
        }

        const nextSequence = (plant.lines?.length || 0) + 1;

        const newLine = this.lineRepo.create({
            lineName: `Line-${nextSequence}`,
            plant,
            lineCapacity,
            capacityUnit: activeUnit,
            status: LineStatus.ACTIVE,
            sequence: nextSequence,
            managerName,
        });

        const savedLine = await this.lineRepo.save(newLine);
        return {
            status: true,
            message: 'Line created successfully',
            data: savedLine,
        };
    }

    async updateLine(dto: UpdateLineDto) {

        const { lineId, plantId, managerName, lineCapacity, capacityUnitId } = dto;

        const line = await this.lineRepo.findOne({
            where: { id: lineId, plant: { id: plantId } },
            relations: ['plant'],
        });

        if (!line) {
            return { status: false, message: "line details not found" }
        }

        const unit = await this.unitRepo.findOne({ where: { id: capacityUnitId } });
        if (!unit) {
            return { status: false, message: 'line capacity unit not found' }
        }

        line.managerName = managerName;
        line.lineCapacity = lineCapacity;
        line.capacityUnit = unit;

        await this.lineRepo.save(line);
        return { status: true, message: "Line updated successfully" }
    }

    async updateLineStatus(dto: UpdateLineStatusDto) {
        const line = await this.lineRepo.findOne({ where: { id: dto.lineId } });
        if (!line) {
           return {status:false,message:"Line not found"}
        }
        line.status = dto.status;
        return await this.lineRepo.save(line);
    }



}
