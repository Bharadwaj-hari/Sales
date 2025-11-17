// src/modules/price-breakup/price-breakup.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PriceBreakup } from '../pricebreakup/pricebreakup.entity';
import { PriceBreakupService } from './pricebreakup.service';
import { PriceBreakupController } from './pricebreakup.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PriceBreakup])],
  controllers: [PriceBreakupController],
  providers: [PriceBreakupService],
})
export class PriceBreakupModule {}
