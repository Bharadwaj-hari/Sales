import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MDCCDocumentController } from '../mdcc/mdcc-document.controller';
import { MDCCDocumentService } from './mdcc.document.services';
import { OneDriveService } from '../onedrive/onedrive.services';
import { MailService } from '../../util/mail/mail.service';
import { StorageService } from '../../util/file-upload/cloud-storage.service';
import { MDCCRequest } from '../mdcc/mdcc-request.entity';
import { MDCCDocument } from '../mdcc/mdcc-document.entity';
import { OrderSplit } from '../order/entity/sub.order.entity';
import { DocumentService } from '../order/services/document.service';
import { DocumentsModule } from '../order/documents.module';
import { MailModule } from 'src/util/mail/mail.module';
import { Document } from '../order/entity/document.entity'; // Import Document entity
import { ApprovalService } from '../order/services/approval.service';
import { Approval } from '../order/entity/approval.entity';
import { OrderModule } from '../order/order.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MDCCRequest, 
      MDCCDocument, 
      OrderSplit,
      Document
    ]),
    DocumentsModule,
    MailModule,
    OrderModule
  ],
  controllers: [MDCCDocumentController],
  providers: [
    MDCCDocumentService,
    OneDriveService,
    MailService,
    StorageService,
    DocumentService
  ],
  exports: [MDCCDocumentService],
})
export class MDCCDocumentModule {}