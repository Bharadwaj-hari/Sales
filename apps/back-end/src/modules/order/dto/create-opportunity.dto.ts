// create-opportunity.dto.ts
import { IsString, IsNumber, IsDateString, IsOptional } from 'class-validator';

export class CreateOpportunityDto {
  @IsString()
  opportunity_name: string;


  @IsString()
  opportunity_id: string;

  @IsString()
  opportunity_owner_id:string;

  @IsDateString()
  close_date: string;

  @IsNumber()
  amount: number;

  @IsString()
  opportunity_owner: string;

  @IsString()
  @IsOptional()
  status?: string;
}