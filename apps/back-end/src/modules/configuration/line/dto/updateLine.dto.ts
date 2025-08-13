// src/line/dto/update-line.dto.ts
import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateLineDto {
  @IsString()
  @IsNotEmpty()
  lineId: string;

  @IsString()
  @IsNotEmpty()
  plantId: string;

  @IsString()
  @IsNotEmpty()
  managerName: string;

  @IsString()
  @IsNotEmpty()
  lineCapacity: string;

  @IsString()
  @IsNotEmpty()
  capacityUnitId: string;
}
