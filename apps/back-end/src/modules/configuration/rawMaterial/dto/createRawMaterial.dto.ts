import { IsNotEmpty, IsString } from "class-validator";


export class CreateRawMaterialDto {

    @IsString()
    @IsNotEmpty()
    materialName: string;

    @IsString()
    @IsNotEmpty()
    materialCode: string;

    @IsString()
    @IsNotEmpty()
    materialDescription: string;

    @IsString()
    @IsNotEmpty()
    materialSourceTime: string;

}