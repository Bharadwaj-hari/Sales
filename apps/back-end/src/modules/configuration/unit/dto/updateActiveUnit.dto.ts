import { IsString } from "class-validator";

export class UpdateActiveUnitDto {
    @IsString()
    paramId:string;

    @IsString()
    unitId:string;
    
}