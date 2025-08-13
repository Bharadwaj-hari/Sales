import { IsString, IsNumber, IsArray } from 'class-validator';
import { CreateModulePageDto } from './create-module.page.dto';


export class CreateModuleDto {
 
    @IsString()
    moduleName: string;

    @IsArray()
    modulePages: CreateModulePageDto[];

    @IsArray()
    roleId:string[];
   
}
