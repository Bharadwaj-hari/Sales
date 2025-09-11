import { Controller, Post, UseInterceptors, UploadedFiles, Body, Get, Param,Put } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { DocumentService } from '../services/document.service';
import { UploadDocumentDto } from '../dto/upload.document.dto';
import { Public } from 'metadata.decorator';

@Public()
@Controller('documents')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Post('upload')
  @UseInterceptors(FilesInterceptor('files')) // multiple or single
  async uploadFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() uploadDto: UploadDocumentDto,
  ) {
    return await this.documentService.uploadFiles(files, uploadDto);
  }

@Get(':orderSplitId')
async getDocuments(@Param('orderSplitId') orderSplitId: string) { // string here
  return await this.documentService.getDocumentsByOrderSplit(orderSplitId);
}


@Post("/get_url")
    async getUrl(@Body() {path}) {
        try {
            return await this.documentService.getSignedUrl(path)
        } catch {
            return { "success": false, message: "Failed to get response" }
        }
    }

  @Put('/extracted-data')
  async updateExtractedData(@Body() updateDto: any) {
    return await this.documentService.updateExtractedData(updateDto);
  }

}
