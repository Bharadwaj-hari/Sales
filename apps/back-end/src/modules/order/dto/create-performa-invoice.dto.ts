// create-performa-invoice.dto.ts
import { IsNotEmpty, IsObject, IsString, IsOptional, IsNumber, IsBoolean, IsArray } from 'class-validator';

export class ProductDetailDto {
  @IsString()
  materialCode: string;

  @IsOptional()
  @IsString()
  materialDescription?: string;

  @IsOptional()
  @IsString()
  wattPeak?: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  pricePerWp: number;

  @IsNumber()
  totalValue: number;

  @IsOptional()
  @IsString()
  salesOrderItem?: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsBoolean()
  isNew?: boolean;

  @IsOptional()
  @IsString()
  CRDD?: string;

  @IsOptional()
  source?: string;
}

export class AddressDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  street?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  postalCode?: string;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  telephone?: string;

  @IsOptional()
  @IsString()
  pan?: string;

  @IsOptional()
  @IsString()
  gstn?: string;

  @IsOptional()
  @IsString()
  email?: string;
}

export class CreateProformaInvoiceDto {

  @IsOptional()
@IsString()
invoiceId?: string;


  @IsOptional()
  @IsString()
  opportunityId: string;

  @IsOptional()
  @IsString()
  soldToParty?: string;

  @IsOptional()
  @IsString()
  splitOrderId?: string;

  @IsNotEmpty()
  @IsObject()
  invoiceData: Record<string, any>;

  @IsOptional()
  @IsArray()
  productDetails?: ProductDetailDto[];

    @IsOptional()
  @IsBoolean()
  isVersionCreation?: boolean;

   @IsOptional()
  items?: any[];

  @IsOptional()
  shipToParty?: any;

  @IsOptional()
  soldToPartyDetails?: any;

  @IsOptional()
  @IsNumber()
  version?: number;

  @IsOptional()
  @IsBoolean()
  newApproval?: boolean;

  @IsOptional()
  @IsString()
  createdBy?: string;

    @IsOptional()
  @IsString()
  customerPO?: string;

  @IsOptional()
  @IsString()
  poDate?: string;
}