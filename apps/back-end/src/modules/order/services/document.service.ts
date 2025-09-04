import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { S3 } from 'aws-sdk';
import { Document } from '../entity/document.entity';
import { OrderSplit } from '../entity/sub.order.entity';
import { UploadDocumentDto } from '../dto/upload.document.dto';

@Injectable()
export class DocumentService {
  private s3: S3;

  constructor(
    @InjectRepository(Document)
    private documentRepository: Repository<Document>,

    @InjectRepository(OrderSplit)
    private orderSplitRepository: Repository<OrderSplit>,
  ) {
    this.s3 = new S3({
      region: process.env.AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    });
  }

  async uploadFiles(files: Express.Multer.File[], uploadDto: UploadDocumentDto): Promise<Document[]> {
    const { orderSplitId } = uploadDto;

    const orderSplit = await this.orderSplitRepository.findOne({ where: { id: orderSplitId } });
    if (!orderSplit) {
      throw new NotFoundException(`OrderSplit with ID ${orderSplitId} not found`);
    }

    const uploadedDocs: Document[] = [];

    for (const file of files) {
      const key = `orders/${orderSplitId}/${Date.now()}-${file.originalname}`;

      await this.s3
        .upload({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        })
        .promise();

      const document = this.documentRepository.create({
        fileName: file.originalname,
        fileUrl: key,
        mimeType: file.mimetype,
        size: file.size,
        orderSplit,
      });

      uploadedDocs.push(await this.documentRepository.save(document));
    }

    return uploadedDocs;
  }

 async getDocumentsByOrderSplit(orderSplitId: number): Promise<any[]> {
  const docs = await this.documentRepository.find({
    where: { orderSplit: { id: orderSplitId } },
  });

  return docs.map((doc) => {
    const signedUrl = this.s3.getSignedUrl('getObject', {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: doc.fileUrl,
      Expires: 60 * 5, // link valid for 5 minutes
    });

    return {
      ...doc,
      signedUrl,
    };
  });
}

}
