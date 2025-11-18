// src/controllers/pdi.controller.ts
import { Controller, Post, Get, Param, Body, UseGuards } from '@nestjs/common';
import { PdiService } from '../PDI/pdi.service';
import { Public } from 'metadata.decorator';
import { IsString, IsNotEmpty } from 'class-validator';


class RequestPDIBodyDto {
   @IsString()
  @IsNotEmpty()
  requestedBy: string;
}


@Public()
@Controller('pdi')
export class PdiController {
  constructor(private readonly pdiService: PdiService) {}

  /**
   * Request PDI for an order split
   * @param orderSplitId - The ID of the order split
   * @param body - Request body containing requestedBy user ID
   * @returns PDI request result
   */
  @Post('request/:orderSplitId')
  async requestPDI(
    @Param('orderSplitId') orderSplitId: string,
    @Body() body: RequestPDIBodyDto
  ) {
    try {
      const result = await this.pdiService.requestPDI(orderSplitId, body.requestedBy);
      return {
        success: true,
        message: 'PDI request submitted successfully',
        data: {
          id: result.id,
          soNumber: result.soNumber,
          PDIRequested: result.PDIRequested,
          PDIRequestedAt: result.PDIRequestedAt,
          PDIRequestedBy: result.PDIRequestedBy
        }
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Get PDI status for an order split
   * @param orderSplitId - The ID of the order split
   * @returns PDI status information
   */
  @Get('status/:orderSplitId')
  async getPDIStatus(@Param('orderSplitId') orderSplitId: string) {
    try {
      const status = await this.pdiService.getPDIStatus(orderSplitId);
      return {
        success: true,
        data: status
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Check if PDI can be requested for an order split
   * @param orderSplitId - The ID of the order split
   * @returns Object indicating if PDI can be requested
   */
  @Get('can-request/:orderSplitId')
  async canRequestPDI(@Param('orderSplitId') orderSplitId: string) {
    try {
      const canRequest = await this.pdiService.canRequestPDI(orderSplitId);
      return {
        success: true,
        data: { canRequest }
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }
}