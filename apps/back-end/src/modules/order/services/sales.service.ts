// sales.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Account } from '../entity/account.entity';
import { Opportunity } from '../entity/opportunity.entity';
import { Quote } from '../entity/quote.entity';
import { QuoteLineItem } from '../entity/qoute.line.entity';
import { CreateSalesDataDto } from '../dto/create-sales-data.dto';


@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(Opportunity)
    private opportunityRepository: Repository<Opportunity>,
    @InjectRepository(Quote)
    private quoteRepository: Repository<Quote>,
    @InjectRepository(QuoteLineItem)
    private lineItemRepository: Repository<QuoteLineItem>,
    private dataSource: DataSource,
  ) {}

  async createSalesData(createSalesDataDto: CreateSalesDataDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    
    await queryRunner.connect();
    await queryRunner.startTransaction();
    
    try {
      const { account, opportunity, quote, line_items } = createSalesDataDto;

      // Create or find account
      let accountEntity = await this.accountRepository.findOne({
        where: { account_name: account.account_name }
      });
      
      if (!accountEntity) {
        accountEntity = this.accountRepository.create(account);
        accountEntity = await this.accountRepository.save(accountEntity);
      }

      // Create opportunity
      const opportunityEntity = this.opportunityRepository.create({
        ...opportunity,
        account: accountEntity
      });
      const savedOpportunity = await this.opportunityRepository.save(opportunityEntity);

      // Create quote
      const quoteEntity = this.quoteRepository.create({
        ...quote,
        opportunity: savedOpportunity
      });
      const savedQuote = await this.quoteRepository.save(quoteEntity);

      // Create line items if provided
      let savedLineItems: QuoteLineItem[] = [];
      if (line_items && line_items.length > 0) {
        const lineItemEntities = line_items.map(item => 
          this.lineItemRepository.create({
            ...item,
            quote: savedQuote
          })
        );
        savedLineItems = await this.lineItemRepository.save(lineItemEntities);
      }

      await queryRunner.commitTransaction();
      
      return {
        account: accountEntity,
        opportunity: savedOpportunity,
        quote: savedQuote,
        line_items: savedLineItems
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

 // sales.service.ts
async getCompleteSalesData() {
  return await this.accountRepository
    .createQueryBuilder('account')
    .leftJoinAndSelect('account.opportunities', 'opportunity')
    .leftJoinAndSelect('opportunity.quotes', 'quote')
    .leftJoinAndSelect('quote.lineItems', 'lineItem')
    .select([
      'account.id',
      'account.account_name',
      'account.bill_to_name',
      'account.ship_to_name',
      'opportunity.id',
      'opportunity.opportunity_name',
      'opportunity.close_date',
      'opportunity.amount',
      'quote.quote_Id',
      'quote.quote_name',
      'quote.status',
      'quote.total_price',
      'lineItem.id',
      'lineItem.material_code',
      'lineItem.quantity',
      'lineItem.sales_price_per_wp',
      'lineItem.approval_status'
    ])
    .getMany();
}


}