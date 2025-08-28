// sales.controller.ts
import { Controller, Post, Body, Get, Param, UsePipes, ValidationPipe } from '@nestjs/common';
import { Public } from 'metadata.decorator';
import { SalesService } from '../services/sales.service';
import { CreateSalesDataDto } from '../dto/create-sales-data.dto';



@Controller('SFDCSales')
@UsePipes(new ValidationPipe({ transform: true }))
export class SalesController {
  constructor(private readonly salesService: SalesService) {}
  @Public()
  @Post('/createCompleteSalesData')
  async createCompleteSalesData(@Body() createSalesDataDto: CreateSalesDataDto) {
    return await this.salesService.createSalesData(createSalesDataDto);
  }

  @Get('/account/:accountName')
  async getAccountDetails(@Param('accountName') accountName: string) {
    return await this.salesService.getCompleteSalesData(accountName);
  }
}