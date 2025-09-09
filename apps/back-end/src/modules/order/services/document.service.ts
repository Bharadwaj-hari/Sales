import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from '../entity/document.entity';
import { OrderSplit } from '../entity/sub.order.entity';
import { UploadDocumentDto } from '../dto/upload.document.dto';
import { StorageService } from 'src/util/file-upload/cloud-storage.service';
import { extractInvoiceDetails } from 'src/util/extended/AI/extract.invoice';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(Document)
    private documentRepository: Repository<Document>,

    @InjectRepository(OrderSplit)
    private orderSplitRepository: Repository<OrderSplit>,

    private readonly storageService: StorageService,
  ) {}

  /**
   * Upload multiple files AND automatically extract invoice data
   */
async uploadFiles(
  files: Express.Multer.File[],
  uploadDto: UploadDocumentDto,
): Promise<{ documents: Document[]; extractionResults: any[] }> {
  const { orderSplitId, opportunityId, userId } = uploadDto;

  let orderSplit: OrderSplit | null = null;



  if (!orderSplitId && !opportunityId) {
    throw new BadRequestException('Either orderSplitId or opportunityId must be provided');
  }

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
  try {
    extractionResults = await extractInvoiceDetails(files);
    if (!extractionResults || !Array.isArray(extractionResults.data)) {
      throw new BadRequestException('Extraction returned invalid data');
    }
  } catch (err) {
    console.error('❌ Extraction failed:', err.message || err);
  }

  return { documents: uploadedDocs, extractionResults: extractionResults?.data || [] };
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
}
