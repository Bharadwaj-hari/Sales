import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

class PaymentDetailsDto {
  @IsOptional()
  @IsString()
  documentUrl?: string;

  @IsOptional()
  extractedData?: any;

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  paymentTerm?: string;
}

class MaterialDto {
  @IsNotEmpty()
  @IsString()
  materialCode: string;

  @IsNotEmpty()
  @IsNumber()
  quantity: number;

  @IsNotEmpty()
  @IsNumber()
  pricePerWp: number;

  @IsNotEmpty()
  @IsNumber()
  totalValue: number;
}

export class CreateOrderSplitDto {
  @IsNotEmpty()
  @IsString()
  shipFrom: string;

  @IsNotEmpty()
  @IsString()
  shipTo: string;

  @IsOptional()
  @IsString()
  comments?: string;

  @IsNotEmpty()
  @IsString()
  billTo: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MaterialDto)
  materials: MaterialDto[];

  @IsNotEmpty()
  @IsString()
  paymentTerm: string;

  @IsNotEmpty()
  @IsString()
  originalOrderId: string; // 👈 should be string if you send `"2345619"`

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => PaymentDetailsDto)
  paymentDetails?: PaymentDetailsDto[];
}
