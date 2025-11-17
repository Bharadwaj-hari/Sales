// src/modules/price-breakup/services/price-breakup.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PriceBreakup } from '../pricebreakup/pricebreakup.entity';
import { CreatePriceBreakupDto } from '../pricebreakup/create-priceBreakup.dto';
import { UpdatePriceBreakupDto } from '../pricebreakup/update-priceBreakup.dto';

@Injectable()
export class PriceBreakupService {
  constructor(
    @InjectRepository(PriceBreakup)
    private readonly priceRepo: Repository<PriceBreakup>,
  ) {}

  async create(dto: CreatePriceBreakupDto): Promise<PriceBreakup> {

    const breakup = this.priceRepo.create({
      ...dto,
    });

    return await this.priceRepo.save(breakup);
  }

  async findAll(): Promise<PriceBreakup[]> {
    return await this.priceRepo.find();
  }

  async findOne(id: string): Promise<PriceBreakup> {
    const breakup = await this.priceRepo.findOne({ where: { id } });
    if (!breakup) throw new NotFoundException('Price breakup not found');
    return breakup;
  }

  async update(id: string, dto: UpdatePriceBreakupDto): Promise<PriceBreakup> {
    const existing = await this.findOne(id);

    Object.assign(existing, dto);

    return await this.priceRepo.save(existing);
  }

  async delete(id: string) {
    const breakup = await this.findOne(id);
    await this.priceRepo.remove(breakup);
    return { message: 'Price breakup deleted successfully' };
  }
}
