// sales.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './entity/account.entity';
import { Opportunity } from './entity/opportunity.entity';
import { Quote } from './entity/quote.entity';
import { QuoteLineItem } from './entity/qoute.line.entity';
import { SalesService } from './services/sales.service';
import { Approval, ApprovalsService } from './services/approval.service';
import { SalesController } from './controllers/sales.controller';
import { OrderSplitService } from './services/order-split.service';
import { OrderSplit } from './entity/sub.order.entity';


@Module({
  imports: [
    TypeOrmModule.forFeature([
    Account, 
    Opportunity, 
    Quote, 
    QuoteLineItem,
    OrderSplit
  ])],
  providers: [SalesService,OrderSplitService,ApprovalsService],
  controllers: [SalesController],
})
export class SalesModule {}