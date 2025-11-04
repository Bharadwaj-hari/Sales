import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './entity/account.entity';
import { Opportunity } from './entity/opportunity.entity';
import { Quote } from './entity/quote.entity';
import { QuoteLineItem } from './entity/qoute.line.entity';
import { SalesService } from './services/sales.service';
import { ApprovalService } from './services/approval.service';
import { SalesController } from './controllers/sales.controller';
import { OrderSplitService } from './services/order-split.service';
import { OrderSplit } from './entity/sub.order.entity';
import { Approval } from './entity/approval.entity';  
import { PaymentDetails } from './entity/paymentDetails.entity';
import { ApprovalController } from './controllers/approval.controller';
import { EmailConfigModule } from '../emailconfig.module';
import { MailModule } from 'src/util/mail/mail.module';
import { CustomersModule } from '../customer/customer.module';
import { ProformaInvoice } from '../order/entity/performa-invoice.entity';
import { ProformaInvoiceService } from '../order/services/performa-invoice.service';
import { ProformaInvoiceController } from '../order/controllers/performa-invoice.controller';
import { FileUploadModule } from 'src/util/file-upload/file-upload.module';
import { DispatchOrder } from '../order/entity/dispatch-order.entity';
import { StorageService } from 'src/util/file-upload/cloud-storage.service';



@Module({
  imports: [
    TypeOrmModule.forFeature([
    Account, 
    Opportunity, 
    Quote, 
    QuoteLineItem,
    OrderSplit,
    Approval,
    PaymentDetails,
    ProformaInvoice,
     DispatchOrder
  ]),
   EmailConfigModule,
   MailModule,
   CustomersModule
  
],
  providers: [SalesService,OrderSplitService,ApprovalService,ProformaInvoiceService,StorageService],
  controllers: [SalesController,ApprovalController, ProformaInvoiceController],
  exports: [ApprovalService,ProformaInvoiceService],
})
export class OrderModule {}