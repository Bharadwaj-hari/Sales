// src/modules/price-breakup/dto/update-price-breakup.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreatePriceBreakupDto } from '../pricebreakup/create-priceBreakup.dto';

export class UpdatePriceBreakupDto extends PartialType(CreatePriceBreakupDto) {}
