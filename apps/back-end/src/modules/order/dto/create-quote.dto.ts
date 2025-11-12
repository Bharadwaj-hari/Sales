// create-quote.dto.ts
import { IsString, IsNumber, IsDateString, IsOptional, IsDecimal } from 'class-validator';

export class CreateQuoteDto {

  @IsString()
  quote_Id: string;
  
  @IsString()
  quote_name: string;

  @IsString()
  @IsOptional()
  record_type?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  incoterms?: string;

  @IsNumber()
  @IsOptional()
  incoterm_cost?: number;

  @IsString()
  @IsOptional()
  ship_from?: string;

  @IsString()
  @IsOptional()
  ship_to?: string;

  @IsString()
  @IsOptional()
  payment_term_cost?: string;

  @IsString()
  @IsOptional()
  customer_purchase_order_number?: string;


  @IsString()
  @IsOptional()
  purchase_order_date?: string;


  @IsString()
  @IsOptional()
  payment_term?: string;

  @IsDateString()
  @IsOptional()
  document_date?: string;

  @IsNumber()
  @IsOptional()
  approved_techinfo_count?: number;

  @IsString()
  @IsOptional()
  single_packaging?: string;

  @IsNumber()
  @IsOptional()
  total_watt_peak_order?: number;

  @IsString()
  @IsOptional()
  module_type?: string;

  @IsString()
  @IsOptional()
  order_price_basis?: string;

  @IsString()
  @IsOptional()
  fg_inspection?: string;

  @IsString()
  @IsOptional()
  inline_inspection?: string;

  @IsString()
  @IsOptional()
  intra_inter_state?: string;

  @IsNumber()
  @IsOptional()
  cgst_percent?: number;

  @IsNumber()
  @IsOptional()
  igst_percent?: number;

  @IsNumber()
  @IsOptional()
  sgst_percent?: number;

  @IsNumber()
  @IsOptional()
  gst_percent?: number;

  @IsNumber()
  @IsOptional()
  tax_applicable?: number;

  @IsNumber()
  subtotal: number;

  @IsNumber()
  grand_total: number;

  @IsNumber()
  @IsOptional()
  discount_percent?: number;

  @IsNumber()
  total_price: number;

  @IsString()
  @IsOptional()
  order_type?: string;

  @IsString()
  @IsOptional()
  sales_organization?: string;

  @IsString()
  @IsOptional()
  distribution_channel?: string;

  @IsString()
  @IsOptional()
  division?: string;

  @IsString()
  @IsOptional()
  plant?: string;

  @IsString()
  @IsOptional()
  production_line_allocation?: string;

  @IsDateString()
  @IsOptional()
  production_start_date?: string;

  @IsDateString()
  @IsOptional()
  dispatch_date?: string;

  @IsDateString()
  @IsOptional()
  production_end_date?: string;

  @IsDateString()
  @IsOptional()
  requested_delivery_date?: string;

  @IsDateString()
  @IsOptional()
  valid_from?: string;

  @IsDateString()
  @IsOptional()
  valid_to?: string;
}