import { IsString, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

// For editing quantity in an item
export class EditQuotationItemDto {
  @IsString()
  @IsNotEmpty()
  SalesQuotation: string;

  @IsString()
  @IsNotEmpty()
  SalesQuotationItem: string;

  @IsString()
  @IsOptional()
  RequestedQuantity: string;

  @IsString()
  @IsOptional()
  Material: string;

}

// For editing header fields
export class EditQuotationHeaderDto {
  @IsString()
  @IsNotEmpty()
  SalesQuotation: string;

  @IsString()
  @IsOptional()
  IncotermsClassification?: string;

  @IsString()
  @IsOptional()
  SalesGroup?: string;

  @IsString()
  @IsOptional()
  SalesOffice?: string;

  @IsString()
  @IsOptional()
  BindingPeriodValidityEndDate?: string;
}

// For editing ship-to party
export class EditQuotationPartnerDto {
  @IsString()
  @IsNotEmpty()
  SalesQuotation: string;

  @IsString()
  @IsNotEmpty()
  Customer: string; // New ship-to party code
}

export class QuotationEditResponseDto {
  status: 'success' | 'error';
  data?: any;
  message?: string;
  timestamp: string;
}