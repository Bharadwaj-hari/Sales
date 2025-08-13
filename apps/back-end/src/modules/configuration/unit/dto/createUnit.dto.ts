import { IsString } from "class-validator";


export class CreateUnitDto {

    @IsString()
    parameterId:string;

    @IsString()
    unitName: string;
}