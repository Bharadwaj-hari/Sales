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
import { Approval } from '../entity/approval.entity';
import { In } from 'typeorm';
import { OrderSplit } from '../entity/sub.order.entity';
import { MailService } from '../../../util/mail/mail.service';
import { emailConfig } from '../../../config/email.config'; 
import { DispatchOrder } from '../entity/dispatch-order.entity';
import { EmailConfigService } from './emailconfig.service';



@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(Opportunity)
    private opportunityRepository: Repository<Opportunity>,
      @InjectRepository(Quote)
  private quoteRepository: Repository<Quote>,       
  @InjectRepository(Approval)
  private approvalRepository: Repository<Approval>,   
    @InjectRepository(QuoteLineItem)
    private lineItemRepository: Repository<QuoteLineItem>,
    private dataSource: DataSource,
     private readonly mailService: MailService,
     @InjectRepository(DispatchOrder)
private dispatchOrderRepository: Repository<DispatchOrder>,
  private readonly emailConfigService: EmailConfigService,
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

           await this.sendOrderCreationEmail({
        orderNo: savedOpportunity.opportunity_id,
        customerName: accountEntity.account_name,
          orderDate: new Date().toLocaleDateString('en-GB'),
       capacity: this.extractCapacity(opportunity.opportunity_name),
        products: savedLineItems.map(item => item.material_code).join(', '),
        quantity: savedLineItems.reduce((sum, item) => sum + (item.quantity || 0), 0).toString(),
        wpBinning: this.formatWpBinning(savedLineItems), // You might need to implement this
      deliveryLocation: quote.ship_to || 'N/A',
       requestedDeliveryDate: quote.requested_delivery_date
  ? new Date(quote.requested_delivery_date).toLocaleDateString('en-GB')
  : 'N/A',
        totalOrderValue: quote.total_price?.toString() || 'N/A'
      });
      
      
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


private async sendOrderCreationEmail(orderData: {
    orderNo: string;
    customerName: string;
    orderDate: string;
    capacity: string;
    products: string;
    quantity: string;
    wpBinning: string;
    deliveryLocation: string;
    requestedDeliveryDate: string;
    totalOrderValue: string;
  }): Promise<void> {
    try {
      // Get dynamic email configuration for "Order Creation"
      const orderCreationEmails = await this.emailConfigService.getEmailsForAction('Order Creation');

      if (orderCreationEmails.length === 0) {
        console.warn('⚠️ No email configuration found for Order Creation action');
        return;
      }

      // Send emails to all configured recipients with team-specific context
      for (const entry of orderCreationEmails) {
        // Since getEmailsForAction returns { email, teamName } for Order Creation
        const { email, teamName } = entry as { email: string; teamName: string };

        await this.mailService.sendMail({
          to: email,
          subject: `New Order Created – ${orderData.orderNo} – ${orderData.customerName} – Capacity (${orderData.capacity}MW)`,
          template: 'order-created',
          dynamicData: {
            ...orderData,
            actionRequiredLabel: `New Order Notification for ${teamName}`, // Use team name
            recipientType: teamName, // Pass team name as recipientType
          },
        });
        console.log(`📩 Sent order creation email to: ${email} for team: ${teamName}`);
      }
      console.log(`✅ Order creation emails sent successfully for order ${orderData.orderNo} to ${orderCreationEmails.length} recipients`);
    } catch (error) {
      console.error('❌ Failed to send order creation emails:', error);
      // Don't throw error to avoid breaking the order creation flow
    }
  }


private extractCapacity(opportunityName: string): string {
  if (!opportunityName) return 'N/A';
  
  // Split by pipe and take the last part
  const parts = opportunityName.split('|');
  const lastPart = parts[parts.length - 1]?.trim() || '';

  // Extract numeric + MW pattern
  const match = lastPart.match(/(\d+(\.\d+)?)\s*MW/i);
  return match ? `${match[1]} MW` : 'N/A';
}

private formatWpBinning(lineItems: QuoteLineItem[]): string {
  if (!lineItems || lineItems.length === 0) return 'N/A';

  const totalQty = lineItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
  if (totalQty === 0) return 'N/A';

  // Build string like: "535 - 30% & 540 - 70%"
  const binningStrings = lineItems.map(item => {
    const wp = item.wattPeak || 'N/A'; // extract Wp value if numeric
    const percentage = ((item.quantity / totalQty) * 100).toFixed(0); // round to nearest integer
    return `${wp} - ${percentage}%`;
  });

  return binningStrings.join(' & ');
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
  /*async getSalesTableData(queryDto: SalesQueryDto) {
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
      ]);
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
  }*/


async getSalesTableData(queryDto: SalesQueryDto) {
  const {
    page = 1,
    limit = 10,
    search = '',
    startDate,
    endDate,
    status,
  } = queryDto;

  const pageNum = Number(page);
  const limitNum = Number(limit);
  const offset = (pageNum - 1) * limitNum;

  const [quotes, total] = await this.quoteRepository
    .createQueryBuilder('quote')
    .leftJoinAndSelect('quote.opportunity', 'opportunity')
    .leftJoinAndSelect('opportunity.account', 'account')
    .leftJoinAndSelect('quote.lineItems', 'lineItems')
    .leftJoinAndSelect('quote.splitOrders', 'splitOrders')
    .leftJoinAndSelect('splitOrders.approvals', 'approvals')
    // 🔽 show latest created first
    .orderBy('quote.created_at', 'DESC')
    .addOrderBy('opportunity.opportunity_id', 'DESC')
    .getManyAndCount();

  const splitOrdersByOpportunity = new Map<string, any[]>();
  for (const q of quotes) {
    const oppId = q.opportunity.opportunity_id;
    const existing = splitOrdersByOpportunity.get(oppId) || [];
    splitOrdersByOpportunity.set(oppId, [...existing, ...(q.splitOrders || [])]);
  }

  const items = quotes.map(q => {
    const oppId = q.opportunity.opportunity_id;
    const aggregatedSplitOrders = splitOrdersByOpportunity.get(oppId) || [];

    return {
      orderNo: oppId,
      quantity: q.opportunity.opportunity_name,
      customer: q.opportunity.account.account_name,
      orderDate: q.opportunity.opportunity_owner,
      salesPersonCode: q.opportunity.salesPersonCode, 
      expectedDeliveryDate: q.requested_delivery_date,
      status: q.status,
      totalOrderValue: q.total_price,
      productName: q.lineItems.map(li => li.material_code).join(', '),
      splitOrders: aggregatedSplitOrders,
    };
  });

  return {
    items,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    hasNextPage: pageNum < Math.ceil(total / limitNum),
    hasPrevPage: pageNum > 1,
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






/*async getDataPerOrder(orderId: string) {
  const data = await this.quoteRepository.findOne({
    where: { opportunity: { opportunity_id: orderId } },
    relations: [
      'lineItems',
      'opportunity',
      'opportunity.account',
      'approvals', // <-- fetch approval status
    ],
  });

  if (!data) return null;

  // Map to include approval status only
  return {
    ...data,
    approvals: data.approvals.map(a => ({
      id: a.id,
      status: a.status,
      createdAt: a.created_at,
      approvedTechInfoCount: a.approved_techinfo_count,
    })),
  };
}*/


/*async getDataPerOrder(orderId:string){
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
}*/

async getDataPerOrder(orderId: string) {
  // Fetch Quote with split orders
  const quote = await this.quoteRepository.findOne({
    where: { opportunity: { opportunity_id: orderId } },
    relations: [
      'lineItems',
      'opportunity',
      'opportunity.account',
      'splitOrders',      // fetch split orders
      'splitOrders.paymentDetails', // optional if needed
      'splitOrders.documents',      // optional if needed
      'splitOrders.approvals',      // fetch approvals separately
    ],
  });

 // console.log('quote',quote);

  if (!quote) return null;



  // Transform split orders to separate approvals
 const splitOrdersMapped = quote.splitOrders.map(split => ({
  ...split,
    isDoCreated: split.isDoCreated,
  approvalData: split.approvals?.map(app => ({
    requestId: app.requestId,
    status: app.status,
    requestType: app.requestType,
    customer: app.customer,
  })) || [],
}));

  return {
    ...quote,
    splitOrdersMapped,
  };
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



async getDataOfUserFromSap(opportunityId: string) {
  const quote = await this.quoteRepository.findOne({
    where: { opportunity: { opportunity_id: opportunityId } },
    relations: ['opportunity', 'opportunity.account'],
  });

  if (!quote || !quote.opportunity.account?.sap_id) {
    console.warn('❌ No SAP ID found for this opportunity');
    return null;
  }

  const sapId = quote.opportunity.account.sap_id;
  console.log('SAP ID:', sapId);

  return await getCustomerData(sapId);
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

// In your createDoNumber method, update the DO creation calls:


  // In sales.service.ts - add this method
// In sales.service.ts - fix the syncApprovalStatusToQuote method
async syncApprovalStatusToQuote(approvalId: number): Promise<void> {
  // Use the correct relation name 'salesOrder' instead of 'orderSplit'
  const approval = await this.approvalRepository.findOne({
    where: { requestId: approvalId },
    relations: ['salesOrder'], // ✅ Correct relation name
  });

  if (!approval || !approval.orderSplitId) {
    console.warn(`[syncApprovalStatusToQuote] No approval or orderSplit found for approvalId: ${approvalId}`);
    return;
  }

  // Find the quote associated with this orderSplit
  const quote = await this.quoteRepository.findOne({
    where: { splitOrders: { id: approval.orderSplitId } },
    relations: ['splitOrders'],
  });

  if (!quote) {
    console.warn(`[syncApprovalStatusToQuote] No quote found for orderSplitId: ${approval.orderSplitId}`);
    return;
  }

  // Map approval status to quote status
  let quoteStatus = quote.status;
  if (approval.status === 'APPROVED') {
    quoteStatus = 'Approved';
  } else if (approval.status === 'REJECTED') {
    quoteStatus = 'Rejected';
  }

  // Update quote status if changed
  if (quoteStatus !== quote.status) {
    await this.quoteRepository.update(quote.id, { status: quoteStatus });
    console.log(`[syncApprovalStatusToQuote] Updated quote ${quote.quote_Id} status from ${quote.status} to ${quoteStatus}`);
  }
}


// sales.service.ts
async createDoNumber(soNumber: string, shipmentRoute: string, dispatchPayload?: any) {
  console.log('dispatchPayload',dispatchPayload);
  try {
    const foundSalesOrder = await getSoDetails(soNumber);
    const SalesOrder = soNumber;
    const ShippingPoint = '1015';

    // Try to update SO details, but continue even if it fails
    try {
      await updateSoDetailsR2R3(SalesOrder, ' ');
      console.log('✅ SO Release completed');
    } catch (releaseError) {
      console.warn('⚠️ SO Release failed, but continuing with DO creation:', releaseError.message);
      console.error('SO Release Error Details:', JSON.stringify(releaseError, null, 2));
    }

    if (dispatchPayload && dispatchPayload.type === 'MULTIPLE') {
      // Handle multiple line items dispatch
      const { lineItems, totalQuantity } = dispatchPayload.dispatchPayload;
      console.log('🔄 Creating multiple dispatch orders for:', lineItems);
      console.log('📦 Total dispatch quantity:', totalQuantity);

      let SalesItem = '';
      let DeliveryQty = '';
      let SalesUnit = '';
       const ShipmentRoute = 
    shipmentRoute || 
    (lineItems.length > 0 && lineItems[0].shipmentRoute) || 
    'IN0001';

      lineItems.forEach((item: any) => {
        const salesItemKey = item.salesOrderItem || '000010';
        const dispatchQuantity = item.quantity || '0';
        const route = item.shipmentRoute || shipmentRoute || 'IN0001';
        SalesItem += `${salesItemKey},`;
        DeliveryQty += `${dispatchQuantity},`;
        SalesUnit += `EA,`;
      });

      // Clean up trailing commas
      SalesItem = SalesItem.replace(/,$/, '');
      DeliveryQty = DeliveryQty.replace(/,$/, '');
      SalesUnit = SalesUnit.replace(/,$/, '');

      const data = {
        d: {
          SalesOrder,
          SalesItem,
          ShippingPoint,
          DeliveryQty,
          SalesUnit,
          ShipmentRoute,
        },
      };

      console.log('📤 Multiple Dispatch SAP Payload:', JSON.stringify(data, null, 2));

      // Create DO in SAP for multiple items
      const response = await createDoFromSAP(data);
      console.log('✅ SAP Multiple DO Creation Response:', response);

      const dispatchNumber = response?.d?.DeliveryDocument || null;
      // Extract SAP creation date from response XML if available
      const sapCreatedAt = response?.entry?.updated
        ? new Date(response.entry.updated)
        : new Date();

      // Mark split order as DO created
      await this.dataSource
        .getRepository(OrderSplit)
        .update({ soNumber }, { isDoCreated: true });

      // Save dispatch order in DB with SAP creation date
      if (dispatchNumber) {
        const splitOrder = await this.dataSource
          .getRepository(OrderSplit)
          .findOne({ where: { soNumber } });

        if (!splitOrder) {
          throw new NotFoundException(`Split Order with SO ${soNumber} not found`);
        }

        const dispatchEntity = this.dispatchOrderRepository.create({
          dispatchOrderNo: dispatchNumber,
          quantity: totalQuantity, // Already a numeric value from dispatchPayload
          sapCreatedAt,
          details: [
            {
              type: 'MULTIPLE_ITEMS',
              lineItems: lineItems.map((item: any) => ({
                materialCode: item.materialCode,
                salesOrderItem: item.salesOrderItem,
                quantity: item.quantity,
                originalQuantity: item.originalQuantity,
              })),
              totalQuantity: totalQuantity,
              shipmentRoute: shipmentRoute,
              createdAt: new Date().toISOString(),
            },
          ],
          orderSplit: splitOrder,
        });

        await this.dispatchOrderRepository.save(dispatchEntity);
        console.log(`🚚 Multiple Item Dispatch Order saved: DO ${dispatchNumber} for SO ${soNumber}, SAP Created At: ${sapCreatedAt}`);
      }

      return {
        success: true,
        dispatchNumber,
        sapCreatedAt: sapCreatedAt.toISOString(),
        message: dispatchNumber
          ? `Dispatch Order ${dispatchNumber} created successfully for ${lineItems.length} line items`
          : 'Multiple item dispatch created, but no number returned from SAP',
        dispatchedItems: lineItems.length,
        totalDispatchedQuantity: totalQuantity,
      };
    } else {
      // Single dispatch order logic (full order dispatch)
      let DeliveryQty = '';
      let SalesItem = '';
      let SalesUnit = '';

      // Calculate total quantity as a number
      const totalQuantity = foundSalesOrder.d.to_Item.results.reduce(
        (sum: number, item: any) => {
          const qty = parseFloat(item.RequestedQuantity || '0');
          return sum + (isNaN(qty) ? 0 : qty);
        },
        0,
      );

      foundSalesOrder.d.to_Item.results.forEach((item: any) => {
        if (item.RequestedQuantity) {
          DeliveryQty += `${item.RequestedQuantity},`;
        }
        if (item.SalesOrderItem) {
          SalesItem += `${item.SalesOrderItem},`;
        }
        SalesUnit += 'EA,';
      });

      // Remove trailing commas
      DeliveryQty = DeliveryQty.replace(/,$/, '');
      SalesItem = SalesItem.replace(/,$/, '');
      SalesUnit = SalesUnit.replace(/,$/, '');

      const data = {
        d: {
          SalesOrder,
          SalesItem,
          ShippingPoint,
          DeliveryQty,
          SalesUnit,
          ShipmentRoute: shipmentRoute,
        },
      };

      console.log('📤 Single Dispatch SAP Payload:', data);

      // Create DO in SAP for full order
      const response = await createDoFromSAP(data);
      console.log('✅ SAP Single DO Creation Response:', response);

      const dispatchNumber = response?.d?.DeliveryDocument || null;
      // Extract SAP creation date from response XML
      const sapCreatedAt = response?.entry?.updated
        ? new Date(response.entry.updated)
        : new Date();

      // Mark split order as DO created
      await this.dataSource
        .getRepository(OrderSplit)
        .update({ soNumber }, { isDoCreated: true });

      // Save dispatch order in DB
      if (dispatchNumber) {
        const splitOrder = await this.dataSource
          .getRepository(OrderSplit)
          .findOne({ where: { soNumber } });

        if (!splitOrder) {
          throw new NotFoundException(`Split Order with SO ${soNumber} not found`);
        }

        const dispatchEntity = this.dispatchOrderRepository.create({
          dispatchOrderNo: dispatchNumber,
          quantity: totalQuantity, // Use numeric totalQuantity
          sapCreatedAt,
          details: [
            {
              type: 'FULL_ORDER',
              totalQuantity: totalQuantity, // Use numeric value
              shipmentRoute: shipmentRoute,
              createdAt: new Date().toISOString(),
            },
          ],
          orderSplit: splitOrder,
        });

        await this.dispatchOrderRepository.save(dispatchEntity);
        console.log(`🚚 Full Order Dispatch Order saved: DO ${dispatchNumber} for SO ${soNumber}, SAP Created At: ${sapCreatedAt}`);
      }

      return {
        success: true,
        dispatchNumber,
        sapCreatedAt: sapCreatedAt.toISOString(),
        message: dispatchNumber
          ? `Dispatch Order ${dispatchNumber} created successfully for full order`
          : 'Full order dispatch created, but no number returned from SAP',
        totalQuantity, // Include for reference
      };
    }
  } catch (error) {
    console.error('❌ Error creating Dispatch Order:', error);
    throw error;
  }
}
async getDispatchOrdersBySplitOrderId(splitOrderId: string | number) {
  try {
    console.log('🔍 Fetching Dispatch Orders for splitOrderId:', splitOrderId);

    const dispatchOrders = await this.dispatchOrderRepository.find({
      where: { orderSplit: { id: String(splitOrderId) } },
      relations: ['orderSplit'],
      order: { createdAt: 'DESC' },
    });

    console.log('📋 Found Dispatch Orders:', JSON.stringify(dispatchOrders, null, 2));

    // Return a cleaned-up mapped response
    return dispatchOrders.map((dispatchOrder) => ({
      id: dispatchOrder.id,
      dispatchOrderNo: dispatchOrder.dispatchOrderNo,
      quantity: dispatchOrder.quantity,
      details: dispatchOrder.details,
      createdAt: dispatchOrder.createdAt,
      sapCreatedAt: dispatchOrder.sapCreatedAt,
      orderSplit: {
        id: dispatchOrder.orderSplit?.id,
        soNumber: dispatchOrder.orderSplit?.soNumber,
        isDoCreated: dispatchOrder.orderSplit?.isDoCreated,
      },
    }));
  } catch (error) {
    console.error(
      `[getDispatchOrdersBySplitOrderId] ❌ Error fetching dispatch orders for ${splitOrderId}:`,
      error
    );
    throw error;
  }
}


}