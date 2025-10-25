// src/customers/dto/create-customer.dto.ts
import { IsString, IsEmail, IsEnum, IsOptional } from 'class-validator';
import { CustomerStatus } from '../Entity/customer.entity';

export class CreateCustomerDto {
  @IsString()
  customerName: string;

  @IsEmail()
  email: string;

  @IsString()
  contactNo: string;

  @IsEnum(CustomerStatus)
  @IsOptional()
  status?: CustomerStatus;

  @IsOptional()
  metadata?: Record<string, any>;
}

