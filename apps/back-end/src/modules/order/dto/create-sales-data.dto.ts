// create-sales-data.dto.ts
import { Type } from 'class-transformer';
import { ValidateNested, IsOptional } from 'class-validator';
import { CreateAccountDto } from './create-account.dto';
import { CreateOpportunityDto } from './create-opportunity.dto';
import { CreateQuoteDto } from './create-quote.dto';
import { CreateLineItemDto } from './create-line-item.dto';


export class CreateSalesDataDto {
  @ValidateNested()
  @Type(() => CreateAccountDto)
  account: CreateAccountDto;

  @ValidateNested()
  @Type(() => CreateOpportunityDto)
  opportunity: CreateOpportunityDto;

  @ValidateNested()
  @Type(() => CreateQuoteDto)
  quote: CreateQuoteDto;

  @ValidateNested({ each: true })
  @Type(() => CreateLineItemDto)
  @IsOptional()
  line_items?: CreateLineItemDto[];
}