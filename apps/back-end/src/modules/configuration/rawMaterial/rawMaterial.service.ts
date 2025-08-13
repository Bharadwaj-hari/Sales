import { InjectRepository } from "@nestjs/typeorm";
import { RawMaterial } from "./rawMaterial.entity";
import { Repository } from "typeorm";
import { CreateRawMaterialDto } from "./dto/createRawMaterial.dto";


export class RawMaterialService {

    constructor(
        @InjectRepository(RawMaterial)
        private readonly rawMaterialRepo: Repository<RawMaterial>,
    ) { }

    async createNewRawMaterial(data: CreateRawMaterialDto) {
        try {
            const newRawMaterial = this.rawMaterialRepo.create(data);
            const created = await this.rawMaterialRepo.save(newRawMaterial);
            console.log('Raw material created:', created);
            return { status: true, message: 'Raw material added success' };
        } catch (error) {
            return { status: false, error: error.message }
        }

    }
    async getRawMaterials() {

        const data = await this.rawMaterialRepo.find()
        return data || []

    }

    async updateRawMaterial(data: any) {
    
    const { id, ...updateData } = data;

    const existing = await this.rawMaterialRepo.findOne({ where: { id } });

    if (!existing) {
        // Optional: throw new NotFoundException(`Raw Material with ID "${id}" not found`);
    }

    await this.rawMaterialRepo.update(id, updateData);

    return this.rawMaterialRepo.findOne({ where: { id } });
}




}