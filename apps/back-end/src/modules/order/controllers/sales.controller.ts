// sales.controller.ts
import { Controller, Post, Body, Get, Param, UsePipes, ValidationPipe, Query } from '@nestjs/common';
import { Public } from 'metadata.decorator';
import { SalesService } from '../services/sales.service';
import { CreateSalesDataDto } from '../dto/create-sales-data.dto';
import { SalesQueryDto } from '../dto/sales-query.dto';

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

  @Public()
  @Get('')
  async getSalesTableData(@Query() queryDto: SalesQueryDto) {
    try {
      return { success: true, data: await this.salesService.getSalesTableData(queryDto) };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }

    @Public()
     @Get('/bom/:material_code')
  async getMaterialBomDetails(@Param('material_code') material_code: string) {
    try {
      const data = await this.salesService.getMaterialBomDetails(material_code);
      return { success: true, data:data.data };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }

  @Public()
  @Get("/order/:orderId")
  async getDataPerOrder(@Param('orderId') orderId: string) {
    try {
      return { success: true, data: await this.salesService.getDataPerOrder(orderId) };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }
    
  
}