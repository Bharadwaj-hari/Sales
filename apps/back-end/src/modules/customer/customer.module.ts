// src/applications/applications.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './Entity/customer.entity';
import { CustomersController } from './customer.controller';
import { CustomersService } from './customers.service';
import { StorageService } from 'src/util/file-upload/cloud-storage.service';


@Module({
  imports: [TypeOrmModule.forFeature([Customer])],
  controllers: [CustomersController],
  providers: [CustomersService,StorageService],
  exports: [CustomersService],
})
export class CustomersModule {}