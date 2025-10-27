import { Controller, Get, Post, Param, Body, Res } from '@nestjs/common';
import { ProformaInvoiceService } from '../services/performa-invoice.service';
import { CreateProformaInvoiceDto } from '../dto/create-performa-invoice.dto';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { Public } from 'metadata.decorator';

@Public()
@Controller('proforma-invoice')
export class ProformaInvoiceController {
  constructor(private readonly service: ProformaInvoiceService) {}

  @Post()
  async create(@Body() dto: CreateProformaInvoiceDto) {
    return this.service.create(dto);
  }

  @Get('uuid/:id')
async getById(@Param('id') id: string) {
  return this.service.findById(id);
}

@Get('uuid/:id/pdf')
async downloadPDFById(@Param('id') id: string, @Res() res: Response) {
  const invoice = await this.service.findById(id);
  const stream = fs.createReadStream(invoice.pdfPath);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename=${path.basename(invoice.pdfPath)}`);
  stream.pipe(res);
}


  @Get(':opportunityId')
  async getAll(@Param('opportunityId') opportunityId: string) {
    return this.service.findAllByOpportunity(opportunityId);
  }

  @Get(':opportunityId/version/:version')
  async getVersion(
    @Param('opportunityId') opportunityId: string,
    @Param('version') version: number,
  ) {
    return this.service.findByVersion(opportunityId, version);
  }

  @Get(':opportunityId/version/:version/pdf')
  async downloadPDF(
    @Param('opportunityId') opportunityId: string,
    @Param('version') version: number,
    @Res() res: Response,
  ) {
    const invoice = await this.service.findByVersion(opportunityId, version);
    const stream = fs.createReadStream(invoice.pdfPath);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=${path.basename(invoice.pdfPath)}`);
    stream.pipe(res);
  }
}
