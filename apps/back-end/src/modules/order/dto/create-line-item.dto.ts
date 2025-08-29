// create-line-item.dto.ts
import { IsString, IsNumber, IsOptional } from 'class-validator';

export class CreateLineItemDto {
  @IsString()
  @IsOptional()
  material_code?: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  sales_price_per_wp: number;

  @IsString()
  @IsOptional()
  approval_status?: string;
}