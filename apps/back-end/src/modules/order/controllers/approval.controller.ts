// src/modules/approval/approval.controller.ts
import { Controller, Post, Body, Get, Param, Put,Req } from '@nestjs/common';
import { ApprovalService, PriceResponse } from '../services/approval.service';
import { CreateApprovalDto } from '../dto/create-approval-dto';
import { Public } from 'metadata.decorator';
import { ParseIntPipe } from '@nestjs/common';

@Public()
@Controller('approvals')
export class ApprovalController {
  constructor(private readonly approvalService: ApprovalService) { }

@Post()
create(@Body() dto: CreateApprovalDto) {
  console.log('dto',dto); // log the received data
  return this.approvalService.createApproval(dto);
}

  @Post('/get-approvals')
  getAll(@Body() dto: any) {
    return this.approvalService.getAllApprovals({ page: dto.page, limit: dto.limit });
  }

   @Get('/get-price')
  async getPrices() { // Add return type
    return await this.approvalService.getMaterialPrices();
  }

  @Get(':orderSplitId')
  getByOrder(@Param('orderSplitId') orderSplitId: string) {
    return this.approvalService.getApprovalsForOrder(orderSplitId);
  }

  // approval.controller.ts
  // approval.controller.ts
  @Put(':id/status')
  async updateApprovalStatus(
    @Param('id', ParseIntPipe) id: number,  // ✅ forces id to number
    @Body() body: { status: 'APPROVED' | 'REJECTED'|'PARTIAL_APPROVED'; lcData?: any; orderId?: string }
  ) {
   // console.log("Incoming updateApprovalStatus body:", body);

    return this.approvalService.updateStatus(
      id,
      body.status,
      body.lcData,
      body.orderId,
    );
  }

    @Get('/ledger-balance/:soldToPartyId')
  async getLedgerBalance(@Param('soldToPartyId') soldToPartyId: string) {
    return this.approvalService.getLedgerBalanceByCustomer(soldToPartyId);
  }

 

  @Get('request/:requestId')
  getApprovalById(@Param('requestId') requestId: string) {
    return this.approvalService.getApprovalById(Number(requestId));
  }

@Put('line-item/:soNumber/:salesOrderItem')
async updateLineItemQuantity(
  @Param('soNumber') soNumber: string,
  @Param('salesOrderItem') salesOrderItem: string,
  @Body() body: { newQuantity?: string; orderSplitId?: string,approvalId:number }, // mark optional
  @Req() req: any
) {
  console.log('Incoming body:', body); // ✅ log payload
  console.log('soNumber:', soNumber, 'salesOrderItem:', salesOrderItem);

  const requestedBy = req.user?.id || 'system';

  if (!body || !body.newQuantity) {
    throw new Error('newQuantity is required in the request body');
  }

  if (!body.orderSplitId) {
    throw new Error('orderSplitId is required in the request body');
  }

  const newQuantityStr = body.newQuantity.toString(); // safe now

  return this.approvalService.updateLineItemQuantity(
    soNumber,
    salesOrderItem,
    {
      newQuantity: newQuantityStr,
      orderSplitId: body.orderSplitId,
      requestedId: body.approvalId
    }
  );
}


}

