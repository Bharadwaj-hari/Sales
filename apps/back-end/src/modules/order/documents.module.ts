import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentController } from '../order/controllers/document.controller';
import { DocumentService } from '../order/services/document.service';
import { FileUploadModule } from '../../util/file-upload/file-upload.module';
import { Document } from '../order/entity/document.entity';
import { OrderSplit } from '../order/entity/sub.order.entity';
import { OrderModule } from './order.module';


@Module({
  imports: [
    TypeOrmModule.forFeature([Document, OrderSplit]), 
     FileUploadModule,OrderModule
  ],
  controllers: [DocumentController],
  providers: [DocumentService],
  exports: [DocumentService],
})
export class DocumentsModule {}
