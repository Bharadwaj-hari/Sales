// src/applications/applications.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './entity/customer.entity';
import { CustomersController } from './customer.controller';
import { CustomersService } from './customers.service';
import { StorageService } from 'src/util/file-upload/cloud-storage.service';
import { Approval } from '../order/entity/approval.entity';
import { AiDocumentExtractorService } from 'src/util/extended/AI/document.extract.invoice';


@Module({
  imports: [TypeOrmModule.forFeature([Customer,Approval])],
  controllers: [CustomersController],
  providers: [CustomersService,StorageService,AiDocumentExtractorService],
  exports: [CustomersService],
})
export class CustomersModule {}