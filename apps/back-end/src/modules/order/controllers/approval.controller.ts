// src/modules/approval/approval.controller.ts
import { Controller, Post, Body, Get, Param, Put } from '@nestjs/common';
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
    console.log("Incoming updateApprovalStatus body:", body);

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

}
