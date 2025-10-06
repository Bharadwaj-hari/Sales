// sales.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Account } from '../entity/account.entity';
import { Opportunity } from '../entity/opportunity.entity';
import { Quote } from '../entity/quote.entity';
import { QuoteLineItem } from '../entity/qoute.line.entity';
import { CreateSalesDataDto } from '../dto/create-sales-data.dto';
import { getBomData } from 'src/util/extended/Material/api.bom';
import { SalesQueryDto } from '../dto/sales-query.dto';
import { getCustomerData, getPaymentTerm } from 'src/util/extended/User/api.user';
import { EditQuotationHeaderDto, EditQuotationItemDto, EditQuotationPartnerDto } from '../dto/edit.so.dto';
import { editHeader, editItemQuantitySAP, editShipToPartySAP } from 'src/util/extended/SalesOrder/api.editSo';
import { getSoDetails } from 'src/util/extended/SalesOrder/api.getSo';
import { createDoFromSAP, getDoFromSAP } from 'src/util/extended/SalesOrder/api.createDo';
import { updateSoDetailsR2R3 } from 'src/util/extended/SalesOrder/api.updateSO';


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

  async updateSalesData(quoteId: string, updateDto: CreateSalesDataDto) {
  const queryRunner = this.dataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    const { account, opportunity, quote, line_items } = updateDto;

    // ✅ Find the quote (this ensures we’re updating existing data)
    const existingQuote = await this.quoteRepository.findOne({
      where: { quote_Id: quoteId },
      relations: ['opportunity', 'opportunity.account', 'lineItems'],
    });

    if (!existingQuote) {
      throw new NotFoundException(`Quote with ID ${quoteId} not found`);
    }

      console.log(`[updateSalesData] Found existing quote:`, existingQuote);

    // ✅ Update Account
    if (account) {
       console.log(`[updateSalesData] Updating account ID ${existingQuote.opportunity.account.id} with`, account);
      await this.accountRepository.update(
        existingQuote.opportunity.account.id,
        account
      );
    }

    // ✅ Update Opportunity
    if (opportunity) {
       console.log(`[updateSalesData] Updating opportunity ID ${existingQuote.opportunity.opportunity_id} with`, opportunity);
      await this.opportunityRepository.update(
        existingQuote.opportunity.opportunity_id,
        opportunity
      );
    }

    // ✅ Update Quote (e.g., totalValue, delivery date, status, etc.)
    if (quote) {
        console.log(`[updateSalesData] Updating quote ID ${existingQuote.id} with`, quote);
      await this.quoteRepository.update(existingQuote.id, quote);
    }
// Force status to Approved on first approval
if (quote) {
  console.log(`[updateSalesData] Updating quote ID ${existingQuote.id} with`, quote);

  const updatedQuote = { ...quote };

  // Always set to Approved regardless of current value
  updatedQuote.status = 'Approved';

  await this.quoteRepository.update(existingQuote.id, updatedQuote);
}


    // ✅ Handle Line Items
    if (line_items && line_items.length > 0) {
      for (const item of line_items) {
        if ((item as any).id) {
          // 🔹 Update existing line item
          console.log(`[updateSalesData] Updating existing line item ID ${(item as any).id} with`, item);
          await this.lineItemRepository.update((item as any).id, item);
        } else {
          // 🔹 Create new line item
           console.log(`[updateSalesData] Creating new line item for quote ID ${existingQuote.id} with`, item);
          const newLineItem = this.lineItemRepository.create({
            ...item,
            quote: existingQuote,
          });
          await this.lineItemRepository.save(newLineItem);
        }
      }

      // Optionally: Remove deleted items if frontend marks them
      const incomingIds = line_items.filter(i => (i as any).id).map(i => (i as any).id);
      const toRemove = existingQuote.lineItems.filter(
        li => !incomingIds.includes(li.id)
      );
      if (toRemove.length > 0) {
        await this.lineItemRepository.remove(toRemove);
      }
    }

    // ✅ Commit transaction
    await queryRunner.commitTransaction();

    // ✅ Refetch updated record
    const updatedQuote = await this.quoteRepository.findOne({
      where: { quote_Id: quoteId },
      relations: ['opportunity', 'opportunity.account', 'lineItems'],
    });

    return updatedQuote;
  } catch (err) {
    await queryRunner.rollbackTransaction();
    throw err;
  } finally {
    await queryRunner.release();
  }
}

 // sales.service.ts
  async getSalesTableData(queryDto: SalesQueryDto) {
    const {
      page = 1,
      limit = 10,
      sortBy = 'orderDate',
      order = 'DESC',
      search = '',
      startDate,
      endDate,
      status,
    } = queryDto;

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    // Build the query
    /*const queryBuilder = this.accountRepository
      .createQueryBuilder('account')
      .innerJoin('account.opportunities', 'opportunity')
      .innerJoin('opportunity.quotes', 'quote')
      .innerJoin('quote.lineItems', 'lineItem')
      .select([
        'opportunity.opportunity_id AS "orderNo"',
        'lineItem.material_code AS "productName"',
        'opportunity.opportunity_name AS "quantity"',
        'account.account_name AS "customer"',
        'opportunity.opportunity_owner AS "orderDate"',
        'quote.requested_delivery_date AS "expectedDeliveryDate"',
        'quote.status AS "status"',
        'quote.total_price AS "totalOrderValue"',
        'quote.quote_Id AS "quoteId"',
      ]);*/
      const queryBuilder = this.accountRepository
  .createQueryBuilder('account')
  .innerJoin('account.opportunities', 'opportunity')
  .leftJoin('opportunity.quotes', 'quote') // <-- left join
  .leftJoin('quote.lineItems', 'lineItem') // <-- left join line items
  .select([
    'opportunity.opportunity_id AS "orderNo"',
    'lineItem.material_code AS "productName"',
    'opportunity.opportunity_name AS "quantity"',
    'account.account_name AS "customer"',
    'opportunity.opportunity_owner AS "orderDate"',
    'quote.requested_delivery_date AS "expectedDeliveryDate"',
    'quote.status AS "status"',
    'quote.total_price AS "totalOrderValue"',
    'quote.quote_Id AS "quoteId"',
  ]);


  
    // Apply search filter
    if (search) {
      queryBuilder.where(
        '(account.account_name ILIKE :search OR quote.quote_Id ILIKE :search OR lineItem.material_code ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Apply date filter
    if (startDate && endDate) {
      queryBuilder.andWhere('opportunity.close_date BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    } else if (startDate) {
      queryBuilder.andWhere('opportunity.close_date >= :startDate', { startDate });
    } else if (endDate) {
      queryBuilder.andWhere('opportunity.close_date <= :endDate', { endDate });
    }


    // Apply status filter
    if (status) {
      queryBuilder.andWhere('quote.status = :status', { status });
    }
    

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply sorting and pagination
const rawItems = await queryBuilder
  .select([
    // 'DISTINCT ON (quote.quote_Id) opportunity.opportunity_id AS "orderNo"',
    'opportunity.opportunity_id AS "orderNo"',
    'lineItem.material_code AS "productName"',
    'opportunity.opportunity_name AS "quantity"',
    'account.account_name AS "customer"',
    'opportunity.opportunity_owner AS "orderDate"',
    'quote.requested_delivery_date AS "expectedDeliveryDate"',
    'quote.status AS "status"',
    'quote.total_price AS "totalOrderValue"',
    'quote.quote_Id AS "quoteId"',
  ])
  .orderBy('quote.quote_Id') // ensures DISTINCT ON works correctly
  .getRawMany();


      console.log('[getSalesTableData] Quotes and statuses:', rawItems.map(i => ({ quoteId: i.quoteId, status: i.status })));


   //   console.log('[getSalesTableData] Raw items fetched:', rawItems);
//console.log('[getSalesTableData] Quote IDs in fetched data:', rawItems.map(item => item.quote_Id || item.quoteId || 'N/A'));
    // Map raw items to DTO
    const items = rawItems.map((item) => ({
      orderNo: item.orderNo,
      productName: item.productName,
      quantity: item.quantity,
      customer: item.customer,
      orderDate: item.orderDate,
      expectedDeliveryDate: item.expectedDeliveryDate,
      status: item.status,
      totalOrderValue: item.totalOrderValue,
    }));

    return {
      items,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      hasNextPage: pageNum <= Math.ceil(total / limitNum),
      hasPrevPage: pageNum >= 1,
    };
  }

  async getStatusValues(): Promise<string[]> {
    const statusValues = await this.accountRepository
      .createQueryBuilder('account')
      .innerJoin('account.opportunities', 'opportunity')
      .innerJoin('opportunity.quotes', 'quote')
      .select('DISTINCT quote.status', 'status')
      .orderBy('quote.status', 'ASC')
      .getRawMany();

    return statusValues.map((item) => item.status);
  }



 async getMaterialBomDetails(material_code:string){
    return await getBomData(material_code);
}






async getDataPerOrder(orderId:string){
    let data= await this.quoteRepository.findOne({
        where: { opportunity: {opportunity_id:orderId} },
        relations: ['lineItems','opportunity','opportunity.account'],
      });

      // let soDetails=await getSoDetails('10001710');
      if(data){
        return data;
      } else{
        return null;
      }
}


/*async getSubOrderDetailsForSo(suborderId:string)
{
  return await getSoDetails(suborderId);
}*/

async getSubOrderDetailsForSo(suborderId: string) {
  try {
    const data = await getSoDetails(suborderId);

   // console.log("SO Details Response for Suborder:", suborderId, JSON.stringify(data, null, 2));

    return data;
  } catch (error) {
    console.error("Error fetching SO details for Suborder:", suborderId, error);
    throw error;
  }
}




 async getDataOfUserFromSap(opportunityId:string){

    let account=await this.quoteRepository.findOne({
        where: { opportunity: {opportunity_id:opportunityId} },
        relations: ['opportunity','opportunity.account'],
    });

    if(account){

        
        return await getCustomerData('1000052'); 
    } else{
      return null;
    }


}

  async getPaymentTerms(paymentTerm:string){
      return getPaymentTerm(paymentTerm)
   }


  async editOrderItem(dto: EditQuotationItemDto) {
    return await editItemQuantitySAP(dto)
  }

  async editHeaderItem(dto: EditQuotationHeaderDto) {
    return await editHeader(dto)
  }

  async editShiptoParty(dto: EditQuotationPartnerDto) {
    return await editShipToPartySAP(dto)
  }

  async createDoNumber(soNumber,shippmentRoute){
    let foundSalesOrder=await getSoDetails(soNumber);
    let DeliveryQty='';
    let SalesItem='';
    let SalesOrder=soNumber;
    let SalesUnit= 'EA,';

    let ShippingPoint='1015';
    await updateSoDetailsR2R3(SalesOrder,' ');
    foundSalesOrder.d.to_Item.results.forEach((item) => {
        
        if(item.RequestedQuantity){
            DeliveryQty+=item.RequestedQuantity+',';
        }
        if(item.SalesOrderItem){
            SalesItem=SalesItem+item.SalesOrderItem+',';
        }
        
        
        

    });


    let data={
         "d" : {
    "SalesOrder" : SalesOrder,
    "SalesItem" : SalesItem,
    "ShippingPoint" : ShippingPoint,
    "DeliveryQty" : DeliveryQty,
    "SalesUnit" : "EA,",
    "ShipmentRoute" : shippmentRoute,
        }

      }

    let response=await createDoFromSAP(data);
    return response;

  }


}