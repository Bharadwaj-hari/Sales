import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from '../entity/document.entity';
import { OrderSplit } from '../entity/sub.order.entity';
import { UploadDocumentDto } from '../dto/upload.document.dto';
import { StorageService } from 'src/util/file-upload/cloud-storage.service';
import { extractInvoiceDetails } from 'src/util/extended/AI/extract.invoice';
import { ApprovalService } from './approval.service';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(Document)
    private documentRepository: Repository<Document>,

    @InjectRepository(OrderSplit)
    private orderSplitRepository: Repository<OrderSplit>,

    private readonly storageService: StorageService,
     private readonly approvalService: ApprovalService,
  ) {}

  /**
   * Upload multiple files AND automatically extract invoice data
   */
async uploadFiles(
  files: Express.Multer.File[],
  uploadDto: UploadDocumentDto,
): Promise<{ documents: Document[]; extractionResults: any[] }> {
  const { orderSplitId, opportunityId, userId } = uploadDto;

  if (!orderSplitId && !opportunityId) {
    throw new BadRequestException('Either orderSplitId or opportunityId must be provided');
  }

  // fetch OrderSplit if needed
  const orderSplit = orderSplitId
    ? await this.orderSplitRepository.findOne({ where: { id: orderSplitId } })
    : null;

  const uploadedDocs: Document[] = [];

  for (const file of files) {
    const storagePath = orderSplitId ? `${orderSplitId}` : `opportunity_${opportunityId}`;
    const fileKey = await this.storageService.uploadFile('orders', storagePath, file);

    const document = this.documentRepository.create({
      fileName: file.originalname,
      fileUrl: fileKey,
      mimeType: file.mimetype,
      size: file.size,
      orderSplit,
      opportunityId: opportunityId || null,
      userId,
    });

    uploadedDocs.push(await this.documentRepository.save(document));
  }

  // --- AUTOMATIC EXTRACTION ---
  let extractionResults: any = null;
  // in DocumentService.uploadFiles
try {
  extractionResults = await extractInvoiceDetails(files);

  if (!extractionResults || !extractionResults.success) {
    throw new BadRequestException('Extraction failed or returned invalid data');
  }

  // attach extraction results to each uploaded doc
  for (const doc of uploadedDocs) {
    await this.documentRepository.update(
      { id: doc.id },
      { extractedData: extractionResults }
    );
  }
} catch (err) {
  console.error('❌ Extraction failed:', err.message || err);
}


  return { documents: uploadedDocs, extractionResults: extractionResults || {} };
}



  /**
   * Fetch documents with signed URLs
   */
  async getDocumentsByOrderSplit(orderSplitId: string): Promise<any[]> {
    const docs = await this.documentRepository.find({
      where: { orderSplit: { id: orderSplitId } },
    });

    const docsWithSignedUrls = await Promise.all(
      docs.map(async (doc) => {
        const signedUrlObj = await this.storageService.getSignedUrl(doc.fileUrl);
        return {
          ...doc,
          signedUrl: signedUrlObj?.path || null,
        };
      }),
    );

    return docsWithSignedUrls;
  }

  async getSignedUrl(path: string) {
    return await this.storageService.getSignedUrl(path);
  }

async updateExtractedData(updateDto: any) {
  const { documentId, ...extractedData } = updateDto;
  console.log('updateExtractedData DTO:', updateDto);

  const doc = await this.documentRepository.findOne({
    where: { id: documentId },
  });

  if (!doc) {
    throw new NotFoundException(`Document not found with id ${documentId}`);
  }

  doc.extractedData = {
    ...(doc.extractedData || {}),
    ...extractedData,
  };

  return await this.documentRepository.save(doc);
}

async deleteDocument(documentId: string): Promise<{ success: boolean; message: string }> {
  try {
    // Convert string ID to number
    const id = parseInt(documentId, 10);
    
    if (isNaN(id)) {
      throw new BadRequestException(`Invalid document ID: ${documentId}`);
    }

    const document = await this.documentRepository.findOne({
      where: { id: id },
    });

    if (!document) {
      throw new NotFoundException(`Document not found with id ${documentId}`);
    }

    // Delete the file from S3 storage
    if (document.fileUrl) {
      await this.storageService.deleteFile(document.fileUrl);
    }

    // Delete the document record from database - use the numeric ID
    await this.documentRepository.delete(id);

    return {
      success: true,
      message: 'Document deleted successfully'
    };
  } catch (error) {
    console.error('Error deleting document:', error);
    if (error instanceof NotFoundException || error instanceof BadRequestException) {
      throw error;
    }
    throw new Error(`Failed to delete document: ${error.message}`);
  }
}

}
