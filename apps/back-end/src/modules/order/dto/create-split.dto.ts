import { IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';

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
  @IsString()
  materialCode: string;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  quantity: number;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  pricePerWp: number;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  totalValue: number;

  @IsNotEmpty()
  originalOrderId: number;

  @IsNotEmpty()
  comments:string;
}