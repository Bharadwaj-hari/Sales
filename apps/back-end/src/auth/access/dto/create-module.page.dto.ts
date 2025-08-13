import { IsString, IsArray, IsOptional } from 'class-validator';
import { CreateActionDto } from './create-action.dto';


export class CreateModulePageDto {
  @IsString()
  modulePage: string;
  
  @IsString()
  modulePageUrl: string;

  @IsArray()
  actions: CreateActionDto[];
}