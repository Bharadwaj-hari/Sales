// sales.controller.ts
import { Controller, Post, Body, Get, Param, UsePipes, ValidationPipe } from '@nestjs/common';
import { Public } from 'metadata.decorator';
import { SalesService } from '../services/sales.service';
import { CreateSalesDataDto } from '../dto/create-sales-data.dto';

@Controller('sales')
@UsePipes(new ValidationPipe({ transform: true }))
export class SalesController {
  constructor(private readonly salesService: SalesService) {}
  @Public()
  @Post('/')
  async createCompleteSalesData(@Body() createSalesDataDto: CreateSalesDataDto) {
    try{
    let results= await this.salesService.createSalesData(createSalesDataDto);
    return {success:true,message:results}
    }catch(ex){
       return {success:false,message:ex}
    }
  }

  @Get('/account/:accountName')
  async getAccountDetails(@Param('accountName') accountName: string) {
    return await this.salesService.getCompleteSalesData(accountName);
  }
}