import { IsString } from "class-validator";
import { PlantStatus } from "src/config/enum/plant.status.enum";

export class CreatePlantDto {
    @IsString()
    plantCode:string;

    @IsString()
    plantName:string;
  
    @IsString()
    workingHours:string;

    @IsString()
    plantManager:string;

    @IsString()
    contactNumber:string;
}