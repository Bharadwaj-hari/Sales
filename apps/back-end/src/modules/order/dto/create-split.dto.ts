import { IsNotEmpty, IsString, IsNumber, IsOptional, ValidateNested } from 'class-validator';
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

export class CreateOrderSplitDto {
  @IsNotEmpty()
  @IsString()
  shipFrom: string;

  @IsNotEmpty()
  @IsString()
  shipTo: string;

  @IsNotEmpty()
  @IsString()
  billTo: string;

  @IsNotEmpty()
  @IsString()
  paymentTerm: string;

  @IsNotEmpty()
  @IsNumber()
  originalOrderId: number;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => PaymentDetailsDto)
  paymentDetails?: PaymentDetailsDto[];
}
