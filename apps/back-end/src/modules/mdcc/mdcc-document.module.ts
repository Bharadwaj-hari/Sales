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

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MDCCRequest, 
      MDCCDocument, 
      OrderSplit
    ]),
  ],
  controllers: [MDCCDocumentController],
  providers: [
    MDCCDocumentService,
    OneDriveService,
    MailService,
    StorageService,
  ],
  exports: [MDCCDocumentService],
})
export class MDCCDocumentModule {}