import { Controller, Post, Body, Get, Param, UsePipes, ValidationPipe, Query } from '@nestjs/common';
import { Public } from 'metadata.decorator';
import { SalesService } from '../services/sales.service';
//import { ApprovalsService, Approval } from '../services/approval.service';
import { CreateSalesDataDto } from '../dto/create-sales-data.dto';
import { SalesQueryDto } from '../dto/sales-query.dto';
import { OrderSplitService } from '../services/order-split.service';
import { CreateOrderSplitDto } from '../dto/create-split.dto';
@Public()
@Controller('sales')
@UsePipes(new ValidationPipe({ transform: true }))
export class SalesController {
  constructor(
              private readonly salesService: SalesService,
              private readonly orderSplitService: OrderSplitService,
   // private readonly approvalsService: ApprovalsService, // 👈 inject approvals service
  ) {}

  @Public()
  @Post('/')
  async createCompleteSalesData(@Body() createSalesDataDto: CreateSalesDataDto) {
    try {
      let results = await this.salesService.createSalesData(createSalesDataDto);
      return { success: true, message: results };
    } catch (ex) {
      return { success: false, message: ex };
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
      return { success: true, data: data.data };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }


  @Get("/order/:orderId")
  async getDataPerOrder(@Param('orderId') orderId: string) {
    try {
      return { success: true, data: await this.salesService.getDataPerOrder(orderId) };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }


  @Post('/order/split')
  async getOrderSplit(@Body() createOrderSplitDto:CreateOrderSplitDto ) {
    try {
      return { success: true, data: await this.orderSplitService.createOrderSplit(createOrderSplitDto) };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }

  @Get('/order/account/:id')
  async getAccountDetails(@Param('id') id:string){
    try {
      return { success: true, data: await this.salesService.getDataOfUserFromSap(id) };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }


  @Get('/order/getPaymentTerms/:search')
  async getPaymentTerms(@Param('search') search:string){
    try {
      return { success: true, data: await this.salesService.getPaymentTerms(search) };
    } catch (error) {
      return { success: false, message: error.message || 'Something went wrong' };
    }
  }



/*   @Public()
  @Get('/approvals')
  async getApprovals(): Promise<{ success: boolean; data: Approval[] }> {
    try {
      const approvals = this.approvalsService.findAll();
      return { success: true, data: approvals };
    } catch (error) {
      return { success: false, data: [] };
    }
  }*/



    @Get('/soDetails/:soNumber')
    async getAsyncSoDetails(@Param('soNumber') soNumber:string){
             try{
                      return {success:true,data:await this.salesService.getSubOrderDetailsForSo(soNumber)}
             }catch{
                return {success:false,data:"unable to get so details"}
             }
    }


   @Post('/createDo/:soNumber')
async createDo(@Param('soNumber') soNumber:string, @Body() dto:any){
  try{
    console.log('📦 Received DO creation request:', {
      soNumber,
      shipmentRoute: dto.shipmentRoute,
      dispatchPayload: dto.dispatchPayload,
      fullPayload: dto
    });
    
    return {
      success: true,
      data: await this.salesService.createDoNumber(
        soNumber, 
        dto.shipmentRoute, 
        dto // Pass the entire dto object as dispatchPayload
      )
    };
  } catch(ex) {
    console.log('❌ Error creating DO:', ex);
    return {success: false, data: "unable to create dispatch order"}
  }
}

    @Get('dispatch-orders/:splitOrderId')
async getDispatchOrders(@Param('splitOrderId') splitOrderId: string) {
  return this.salesService.getDispatchOrdersBySplitOrderId(splitOrderId);
}

    
 



  

  
    
  
}
