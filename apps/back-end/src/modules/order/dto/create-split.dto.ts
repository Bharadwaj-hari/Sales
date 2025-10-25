import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  ValidateNested,
  IsArray,
  IsDateString,
  IsBoolean,
  IsObject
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
  pricePerWp: any;

  @IsNotEmpty()
  @IsNumber()
  totalValue: number;

  @IsOptional()
  @IsString()
  description?: string;
}

class AdditionalDetailsDto {
  @IsOptional()
  @IsString()
  requestedDeliveryDate?: string;

  @IsOptional()
  @IsString()
  shippingCondition?: string;

  @IsOptional()
  @IsBoolean()
  completeDeliveryIsDefined?: boolean;

  @IsOptional()
  @IsString()
  incotermsClassification?: string;


  @IsOptional()
  @IsString()
  priceListType?: string;

  @IsOptional()
  @IsString()
  salesGroup?: string;

  @IsOptional()
  @IsString()
  salesOffice?: string;

  @IsOptional()
  @IsString()
  sdDocumentReason?: string;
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
  orderDate?: string;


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
  originalOrderId: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => AdditionalDetailsDto)
  additionalDetails?: AdditionalDetailsDto;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => PaymentDetailsDto)
  paymentDetails?: PaymentDetailsDto[];

  @IsOptional()
  salesPerson?: string; 

  @IsOptional()
  @IsObject()
  accountInfo?: any;

}