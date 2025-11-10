import { IsNotEmpty, IsObject, IsString, IsOptional, IsNumber, IsBoolean } from 'class-validator';

export class CreateProformaInvoiceDto {
  @IsOptional()
  @IsString()
  opportunityId: string;

  @IsOptional()
  soldToParty?: string;
  

  @IsOptional()
  @IsString()
  splitOrderId?: string;

  @IsNotEmpty()
  @IsObject()
  invoiceData: Record<string, any>;

  @IsOptional()
  @IsNumber()
  version?: number;

    @IsOptional()
  @IsBoolean()
  newApproval?: boolean;

  @IsOptional()
  @IsString()
  createdBy?: string;
}
