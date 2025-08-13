import { IsString } from "class-validator";


export class CreateLineDto {

    @IsString()
    plantId: string;

    @IsString()
    lineCapacity: string;
    
    @IsString()
    managerName:string;

}