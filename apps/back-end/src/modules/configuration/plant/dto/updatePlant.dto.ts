import { Type } from "class-transformer";
import { IsOptional, IsString, ValidateNested } from "class-validator";


export class UpdatePlantDto {
  @IsOptional()
  @IsString()
  plantCode?: string;

  @IsOptional()
  @IsString()
  plantName?: string;

  @IsOptional()
  @IsString()
  workingHours?: string;

  @IsOptional()
  @IsString()
  plantManager?: string;

  @IsOptional()
  @IsString()
  contactNumber?: string;
}


export class UpdatePlantData {
  @IsString()
  id: string;

  @ValidateNested()
  @Type(() => UpdatePlantDto)
  data: UpdatePlantDto;
}