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

  @Public()
  @Get('')
  async getSalesOrderDetails() {
    try{
        return {success:true,data:await this.salesService.getSalesTableData()}
    }catch(ex){
        return {success:false,message:ex.message}
    };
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
    
  
}