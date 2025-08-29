// create-account.dto.ts
import { IsString, IsOptional, IsPostalCode } from 'class-validator';

export class CreateAccountDto {
  @IsString()
  account_name: string;


  @IsString()
  @IsOptional()
  sap_id: string;

  @IsString()
  @IsOptional()
  bill_to_name?: string;

  @IsString()
  @IsOptional()
  bill_to_street?: string;

  @IsString()
  @IsOptional()
  bill_to_state?: string;

  @IsString()
  @IsOptional()
  bill_to_country?: string;

  @IsString()
  @IsOptional()
  @IsPostalCode('any')
  bill_to_zip?: string;

  @IsString()
  @IsOptional()
  ship_to_name?: string;

  @IsString()
  @IsOptional()
  ship_to_street?: string;

  @IsString()
  @IsOptional()
  ship_to_state?: string;

  @IsString()
  @IsOptional()
  ship_to_country?: string;

  @IsString()
  @IsOptional()
  @IsPostalCode('any')
  ship_to_zip?: string;
}