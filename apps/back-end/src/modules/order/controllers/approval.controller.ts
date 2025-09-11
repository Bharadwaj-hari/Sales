// src/modules/approval/approval.controller.ts
import { Controller, Post, Body, Get, Param, Patch } from '@nestjs/common';
import { ApprovalService } from '../services/approval.service';
import { CreateApprovalDto } from '../dto/create-approval-dto';
import { Public } from 'metadata.decorator';

@Public()
@Controller('approvals')
export class ApprovalController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Post()
  create(@Body() dto: CreateApprovalDto) {
    return this.approvalService.createApproval(dto);
  }

    @Post('/get-approvals')
  getAll(@Body() dto:any) {
    return this.approvalService.getAllApprovals({ page: dto.page, limit: dto.limit });
  }

  @Get(':orderSplitId')
  getByOrder(@Param('orderSplitId') orderSplitId: string) {
    return this.approvalService.getApprovalsForOrder(orderSplitId);
  }

@Patch(':id/:status')
updateStatus(
  @Param('id') id: string,
  @Param('status') status: 'APPROVED' | 'REJECTED',
) {
  const requestId = Number(id); // convert string to number
  return this.approvalService.updateStatus(requestId, status);
}

@Get('request/:requestId')
getApprovalById(@Param('requestId') requestId: string) {
  return this.approvalService.getApprovalById(Number(requestId));
}




}
