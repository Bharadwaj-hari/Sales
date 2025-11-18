import { Controller, Post, Get, Delete, Body, Param,Query, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MDCCDocumentService } from '../mdcc/mdcc.document.services';
import { Public } from 'metadata.decorator';

@Public()
@Controller('mdcc-documents')
export class MDCCDocumentController {
  constructor(private readonly mdccDocumentService: MDCCDocumentService) {}

  // Test endpoint
  @Get('test')
  async test() {
    return { 
      message: 'MDCC Documents API is working!',
      timestamp: new Date().toISOString()
    };
  }

  @Post('request')
  async createMDCCRequest(@Body() body: { userId: string; splitOrderId: string }) {
    console.log('📦 Creating MDCC request:', body);
    try {
      const result = await this.mdccDocumentService.createMDCCRequest(body.userId, body.splitOrderId);
      console.log('✅ MDCC request created:', { 
        id: result.id, 
        customerEmail: result.customerEmail 
      });
      return result;
    } catch (error) {
      console.error('❌ Error creating MDCC request:', error);
      throw error;
    }
  }

  @Post('upload/:requestId/:folderType')
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Param('requestId') requestId: string,
    @Param('folderType') folderType: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('userId') userId: string,
  ) {
    console.log('📤 Uploading document:', { requestId, folderType, fileName: file?.originalname });
    return await this.mdccDocumentService.uploadDocument(requestId, folderType, file, userId);
  }

  @Post('send/:requestId')
  async sendDocumentsToCustomer(
    @Param('requestId') requestId: string,
    @Body('userId') userId: string,
  ) {
    console.log('📧 Sending documents to customer:', { requestId, userId });
    const shareLink = await this.mdccDocumentService.sendDocumentsToCustomer(requestId, userId);
    return { shareLink };
  }

  @Get('documents/:requestId')
  async getDocuments(
    @Param('requestId') requestId: string,
    @Body('userId') userId: string,
  ) {
    return await this.mdccDocumentService.getMDCCRequestDocuments(requestId, userId);
  }

  @Delete('document/:documentId')
  async deleteDocument(
    @Param('documentId') documentId: string,
    @Body('userId') userId: string,
  ) {
    await this.mdccDocumentService.deleteDocument(documentId, userId);
    return { message: 'Document deleted successfully' };
  }

  // Get existing MDCC request for a split order
 @Get('request/:splitOrderId')
async getRequestBySplitOrder(
  @Param('splitOrderId') splitOrderId: string,
  @Query('userId') userId: string,
) {
  const request = await this.mdccDocumentService.getRequestBySplitOrder(splitOrderId, userId);

  if (!request) {
    return { exists: false };
  }

  return { exists: true, request };
}
}