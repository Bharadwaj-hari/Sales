// src/modules/price-breakup/controllers/price-breakup.controller.ts
import { Controller, Post, Body, Get, Param, Patch, Delete } from '@nestjs/common';
import { PriceBreakupService } from '../pricebreakup/pricebreakup.service';
import { CreatePriceBreakupDto } from '../pricebreakup/create-priceBreakup.dto';
import { UpdatePriceBreakupDto } from '../pricebreakup/update-priceBreakup.dto';
import { Public } from 'metadata.decorator';

@Public()
@Controller('price-breakup')
export class PriceBreakupController {
  constructor(private readonly service: PriceBreakupService) {}

  @Post()
  create(@Body() dto: CreatePriceBreakupDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePriceBreakupDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.delete(id);
  }
}
