import { Controller, Post, Get, Delete, Body, Param, Query, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MDCCDocumentService } from '../mdcc/mdcc.document.services';
import { Public } from 'metadata.decorator';

@Public()
@Controller('mdcc-documents')
export class MDCCDocumentController {
  constructor(private readonly mdccDocumentService: MDCCDocumentService) {}


     @Post('send-onedrive-link')
  async sendOneDriveLinkToCustomer(
    @Body() body: { userId: string; splitOrderId: string; oneDriveLink: string },
  ) {
    return await this.mdccDocumentService.sendOneDriveLinkToCustomer(
      body.userId,
      body.splitOrderId,
      body.oneDriveLink
    );
  }

   @Post('upload-certificate/:splitOrderId')
  @UseInterceptors(FileInterceptor('file'))
  async uploadMDCCCertificate(
    @Param('splitOrderId') splitOrderId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { userId: string },
  ) {
    return this.mdccDocumentService.uploadMDCCCertificate(
      splitOrderId,
      file,
      body.userId
    );
  }

  @Get('certificates/:splitOrderId')
  async getMDCCCertificates(@Param('splitOrderId') splitOrderId: string) {
    return this.mdccDocumentService.getMDCCCertificates(splitOrderId);
  }

  @Delete('certificate/:documentId')
  async deleteMDCCCertificate(@Param('documentId') documentId: string) {
    return this.mdccDocumentService.deleteMDCCCertificate(documentId);
  }

}