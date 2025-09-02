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


@Module({
  imports: [
    TypeOrmModule.forFeature([
    Account, 
    Opportunity, 
    Quote, 
    QuoteLineItem
  ])],
  providers: [SalesService,ApprovalsService],
  controllers: [SalesController],
})
export class SalesModule {}