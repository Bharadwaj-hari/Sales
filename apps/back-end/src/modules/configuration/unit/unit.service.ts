import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Parameter } from "./entity/parameter.entity";
import { Unit } from "./entity/unit.entity";
import { CreateParameterDto } from "./dto/createParameter.dto";
import { CreateUnitDto } from "./dto/createUnit.dto";
import { UpdateActiveUnitDto } from "./dto/updateActiveUnit.dto";

export class UnitService {


    constructor(
        @InjectRepository(Parameter)
        private readonly parameterRepo: Repository<Parameter>,
        @InjectRepository(Unit)
        private readonly unitRepo: Repository<Unit>,
    ) { }

    async createNewParameter(data: CreateParameterDto) {

        const existing = await this.parameterRepo.findOne({ where: { parameterName: data.parameterName } });
        if (existing) {
            return { status: false, message: 'Parameter already exist' };
        }

        const created = this.parameterRepo.create({ parameterName: data.parameterName });

        return await this.parameterRepo.save(created);

    }

    async createNewUnit(data: CreateUnitDto) {
        const { parameterId, unitName } = data;

        const parameter = await this.parameterRepo.findOne({ where: { id: parameterId }, relations: ['units'] });
        if (!parameter) {
            return { status: false, message: "Parameter does not exit" }
        }

        const exists = parameter.units?.find((unit) => unit.unitName === unitName);
        if (exists) {
            return { status: false, message: 'Unit already exists for this parameter' };
        }

        const newUnit = this.unitRepo.create({
            unitName,
            parameter,
            status: parameter.units.length === 0, // first unit becomes active by default
        });

        const saved = await this.unitRepo.save(newUnit);
        return {
            ...saved,
            status: true,
            message: 'Unit created successfully',
        };
    }


    async getAllParametersWithUnits() {
        return this.parameterRepo.find({ relations: ['units'] });
    }

    async changeActiveUnitForParameter(data: UpdateActiveUnitDto) {
        const parameter = await this.parameterRepo.findOne({
            where: { id: data.paramId },
            relations: ['units'],
        });

        if (!parameter) {
            return { status: false, message: "Parameter not found!" }
        }

        for (const unit of parameter.units) {
            unit.status = unit.id === data.unitId;
        }

        await this.unitRepo.save(parameter.units);
        return { status: true, message: 'Active unit updated successfully' };
    }

}