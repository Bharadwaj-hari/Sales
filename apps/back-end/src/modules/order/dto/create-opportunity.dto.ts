// create-opportunity.dto.ts
import { IsString, IsNumber, IsDateString, IsOptional ,IsNumberString} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateOpportunityDto {
  @IsString()
  opportunity_name: string;


  @IsString()
  opportunity_id: string;

  @Transform(({ value }) => value !== undefined ? String(value) : undefined)
@IsString()
@IsOptional()
opportunity_owner_id?: string;

@IsString()
@IsOptional()
salesPersonCode?: string;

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