import { IsArray, IsNotEmpty, IsNumber, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class RawMaterialQuantityDto {
  @IsString()
  @IsNotEmpty()
  materialId: string;

  @IsNumber()
  @IsNotEmpty()
  quantity: number;
}

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  productName: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RawMaterialQuantityDto)
  rawMaterials: RawMaterialQuantityDto[];
}