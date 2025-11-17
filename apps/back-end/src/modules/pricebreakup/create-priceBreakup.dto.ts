// src/modules/price-breakup/dto/create-price-breakup.dto.ts
import { IsString, IsNumber, IsOptional, IsObject } from 'class-validator';

export class CreatePriceBreakupDto {
  @IsString()
  salesOrderNumber: string;

  @IsString()
  customerName: string;

  @IsString()
  productModule: string;

  @IsString()
  pricePerWp: string;

  @IsNumber()
  moduleInsurance: number;

  @IsNumber()
  interestOnPaymentTerms: number;

  @IsNumber()
  freight: number;

  @IsNumber()
  hedgingCost: number;

  @IsNumber()
  workingCapitalCost: number;

  @IsNumber()
  spares: number;

  @IsNumber()
  contingency: number;

  @IsNumber()
  totalAllocatedCost: number;

  @IsString()
  createdBy: string;

  @IsOptional()
  @IsObject()
  details?: Record<string, any>;
}
