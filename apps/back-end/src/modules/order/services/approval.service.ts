import { Injectable, NotFoundException, InternalServerErrorException, } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Approval } from '../entity/approval.entity';
import { CreateApprovalDto } from '../dto/create-approval-dto';
import { Document } from '../entity/document.entity';
import { updateSalesOrderLCStrictJSON } from '../../../util/extended/SalesOrder/api.lcBg';
import { addLineItemsSoNumber } from 'src/util/extended/SalesOrder/api.addLineItems';
import { SapLineItemEdit } from '../../../util/extended/SalesOrder/api.editSo'
import { join } from "path";
import { Logger } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { dummy } from './priceData';
import { getLedgerBalance } from 'src/util/extended/SalesOrder/api.getLedgerbalance';
import { API_ROUTES } from '../../../util/extended/api.constant';
import { fetchPricingElements, updatePriceElement } from '../../../util/extended/SalesOrder/api.priceChange';
import { EditLineItems } from 'src/util/extended/SalesOrder/api.lineitemEdit';
import { Raw } from 'typeorm';
import { SalesService } from '../../order/services/sales.service';
import { CreateSalesDataDto } from '../dto/create-sales-data.dto';
import { CreateQuoteDto } from '../dto/create-quote.dto';
import { EmailConfigService } from './emailconfig.service';
import { MailService } from 'src/util/mail/mail.service';
import { ACTIONS } from '../../../config/actions.config';
import { Template } from 'src/config/enum/template.enum';
import { ActionsService } from '../services/actions.service';
import { CreateProformaInvoiceDto } from '../dto/create-performa-invoice.dto';



interface PriceDataItem {
  Material: string;
  Material_Description: string;
  Watpeak: number;
  Amount: string;
  Condition_Currency: string;
  Valid_From: string;
  Valid_To: string;
}

export interface PriceResponse {
  material: string;
  description: string;
  wattPeak: number;
  price: number;
  currency: string;
  validFrom: string;
  validTo: string;
}
import { updateSoDetailsR2R3 } from 'src/util/extended/SalesOrder/api.updateSO';
import { editShipToParty, IncotermsClassification } from 'src/util/extended/SalesOrder/api.editHedder';
import { CreateUserDto } from 'src/util/extended/Customer_creation/createUser';
import { CustomersService } from 'src/modules/customer/customers.service';
import { ProformaInvoiceService } from '../services/performa-invoice.service';





export interface ApprovalResponse {
  id: number;
  orderId: string;
  customer: string;
  orderAmount: string;
  requestType: string;
  requestedBy: string;
  requestedDate: string;
  createdAt: string;
  updatedAt: string;
  status: 'Approved' | 'Declined' | 'Pending' | 'Partial Approved';
  paymentRefNo?: string;
  paymentMethod?: string;
  lcNumber?: string;
  lcAmount?: string;
  bgNumber?: string;
  bgAmount?: string;
  validFrom?: string;
  validTo?: string;
  paymentDate?: string;
  paymentDownloadUrl?: string; // For downloading uploaded file
  details?: any;
  extractedData?: any;
  salesPerson?: string | null;
  orderSplitId: string;
  opportunityId?: string;
}

interface LCData {
  Lc_Number: string;
  Lc_Amount: string;
  Lc_currency: string;
  Lc_expiry: string;
}

@Injectable()
export class ApprovalService {
  private readonly logger = new Logger(ApprovalService.name);
  constructor(
    @InjectRepository(Approval)
    private approvalRepo: Repository<Approval>,
    private salesService: SalesService,
    private emailConfigService: EmailConfigService, // ✅ inject here
    private mailService: MailService,
    private actionsSercice: ActionsService,
    private customerService: CustomersService,
    private readonly proformaInvoiceService: ProformaInvoiceService,
  ) { }



  async getMaterialPrices() {
    const priceData = dummy;

    try {
      const prices = priceData.data.map((item) => ({
        material: item.Material,
        description: item.Material_Description,
        wattPeak: item.Watpeak,
        price: parseFloat(item.Amount),
        currency: item.Condition_Currency,
        validFrom: item.Valid_From,
        validTo: item.Valid_To,
      }));

      return prices;
    } catch (err) {
      this.logger.error(`Error processing price data: ${err.message}`);
      throw new InternalServerErrorException('Failed to process material prices');
    }
  }

  async getLedgerBalanceByCustomer(soldToPartyId: string) {
    try {
      const response = await getLedgerBalance(soldToPartyId);
      return response;
    } catch (error) {
      this.logger.error(`Error fetching ledger balance: ${error.message}`);
      throw new InternalServerErrorException('Failed to fetch ledger balance');
    }
  }

  async createApproval(dto: CreateApprovalDto) {

    const approval = this.approvalRepo.create({
      ...dto,
      requestedBy: dto.requestedBy
        ? ({ id: dto.requestedBy } as any) // 👈 convert string userId into UserEntity reference
        : undefined,
      requestedDate: new Date(),
    });


    if (dto.orderSplitId) {
      const docs = await this.approvalRepo.manager.find(Document, {
        where: { orderSplit: { id: dto.orderSplitId } },
        order: { uploadedAt: 'DESC' },
      });

      // ✅ Only fallback to document if frontend didn’t send extractedData
      if (dto.details) {
        approval.details = {
          ...(dto.details || {}), // take everything sent from frontend
          subOrder: {
            ...(dto.details.subOrder || {}),
            products: dto.details.subOrder?.products || [],
          },
        };

        // If backend finds extractedData, only inject it if frontend didn’t already send it
        if (
          (!dto.details.extractedData ||
            Object.keys(dto.details.extractedData).length === 0) &&
          docs.length > 0
        ) {
          const latestDoc = docs[0];
          approval.details.extractedData = latestDoc.extractedData || {};
        }
      }

    }

    const normalizedType = (approval.requestType || "").replace(/\s+/g, "_").toUpperCase();
    if (normalizedType === "LINE_ITEM" && approval.details?.changedProducts) {
      const updatedProducts = [];

      for (const product of approval.details.changedProducts) {
        // Always assign new salesOrderItem for new products
        if (product.isNew) {
          const nextItem = await this.getNextSalesOrderItem(dto.orderSplitId, dto.orderId);
          product.salesOrderItem = nextItem;
        }
        updatedProducts.push(product);
      }

      approval.details.changedProducts = updatedProducts;
    }
    const savedApproval = await this.approvalRepo.save(approval);

    if (savedApproval.requestedBy?.email) {
      await this.mailService.sendMail({
        to: savedApproval.requestedBy.email,
        subject: `Approval Notification: ${savedApproval.requestType}`,
        template: Template.approval, // your Handlebars template filename
        dynamicData: {
          name: savedApproval.requestedBy?.email,
          requestType: savedApproval.requestType,
          orderId: savedApproval.orderId,
          orderAmount: savedApproval.orderAmount,
          status: savedApproval.status,
        },
      });
    }

    await this.sendEmailForAction(savedApproval);


    return savedApproval;
  }


  // approval.service.ts
  async getApprovalsForOrder(orderSplitId: string) {
    const approvals = await this.approvalRepo.find({
      where: { orderSplitId },
      order: { createdAt: 'DESC' },
      relations: ['requestedBy'],
    });

    return approvals.map((approval) => ({
      id: approval.displayCode,   // ✅ return displayCode instead of requestId
      orderId: approval.orderId,
      orderAmount: approval.orderAmount,
      customer: approval.customer,
      requestType: approval.requestType,
      requestedBy: approval.requestedBy?.email || '',
      requestedDate: approval.requestedDate,
      createdAt: approval.createdAt ? approval.createdAt.toISOString() : '', // ✅ Include createdAt
      updatedAt: approval.updatedAt ? approval.updatedAt.toISOString() : '', // ✅ Include updatedAt
      status: approval.status,
      details: {
        ...approval.details,
        changedProducts: approval.details?.changedProducts?.map((p: any) => ({
          ...p,
          salesOrderItem: p.salesOrderItem || null,
          originalWp: p.originalWp || null,
        })) || [],
      },

      orderSplitId: approval.orderSplitId,
    }));
  }

  private async getNextSalesOrderItem(orderSplitId: string, salesOrderId?: string): Promise<string> {
    return await this.approvalRepo.manager.transaction(async (em) => {
      const qb = em.createQueryBuilder(Approval, "approval")
        .setLock("pessimistic_write"); // FOR UPDATE

      if (salesOrderId) {
        qb.where("approval.orderId = :salesOrderId", { salesOrderId });
      } else {
        qb.where("approval.orderSplitId = :orderSplitId", { orderSplitId });
      }

      // Only select the changedProducts JSON to avoid joining relations
      const approvals = await qb.getMany();

      const usedItems = new Set<number>();
      approvals.forEach(a => {
        a.details?.changedProducts?.forEach((p: any) => {
          if (p.salesOrderItem) usedItems.add(Number(p.salesOrderItem));
        });
      });

      let next = 20;
      while (usedItems.has(next)) next += 10;

      return String(next).padStart(6, "0");
    });
  }
  async updateStatus(
    requestId: number,
    status: 'APPROVED' | 'REJECTED' | "PARTIAL_APPROVED",
    payloadFromClient?: any,
    orderId?: string
  ) {
    //  console.log('Service updateStatus called with:', { requestId, status, payloadFromClient, orderId });

    // 1️⃣ Update status in DB

    const approval = await this.approvalRepo.findOne({ where: { requestId } });

    if (!approval) throw new NotFoundException(`Approval with requestId ${requestId} not found`);

    // 1️⃣ If this is the first approval triggered to R1 → mark as Partial Approved
    if (status === 'APPROVED') {
      const normalizedType = approval.requestType?.replace(/\s+/g, '_').toUpperCase();

      // ✅ Apply Partial Approved only for PAYMENT and EXCEPTION approvals
      if (['PAYMENT', 'EXCEPTION'].includes(normalizedType)) {
        if (approval.status === 'Pending') {
          // First approval → Partial Approved (R1)
          status = 'PARTIAL_APPROVED';
          console.log(`[R1 TRIGGER] First approval for ${normalizedType} requestId=${requestId}`);
        } else if (approval.status === 'PARTIAL_APPROVED') {
          // Second approval → Fully Approved (R2)
          status = 'APPROVED';
          console.log(`[R2 TRIGGER] Second approval for ${normalizedType} requestId=${requestId}`);
        }
      } else {
        // For all other types (e.g., PRICE_CHANGE, LINE_ITEM, etc.)
        status = 'APPROVED';
        console.log(`[Direct APPROVAL] ${normalizedType} → directly marked as APPROVED`);
      }
    }

    approval.status = status;
    const updatedApproval = await this.approvalRepo.save(approval);

    console.log(`Status updated in DB: ${updatedApproval.status}`);

    await this.approvalRepo.save({ ...updatedApproval, status });
    console.log('Fetched approval from DB:', approval);

    await this.salesService.syncApprovalStatusToQuote(requestId);

    // 2️⃣ Normalize requestType
    const requestType = approval.requestType?.replace(/\s+/g, '_').toUpperCase();
    console.log('Normalized requestType:', requestType);
    if (status === 'APPROVED' && (requestType === 'LINE_ITEM' || requestType === 'PRICE_CHANGE')) {
      await this.triggerProformaInvoiceUpdate(approval, requestType);
    }

    
    if (requestType === "CUSTOMER_CREATE") {

      let customer = await this.customerService.findOne(approval.details.id)
      payloadFromClient?.comments && await this.customerService.save({ ...customer, metadata: { ...customer.metadata, comment: payloadFromClient.comments }, status: "declined" })
    }

    try {
      if (status === 'APPROVED' || requestType === 'EXCEPTION' || requestType === "CUSTOMER_CREATE") {
        // Map of handlers by requestType
        const handlers: Record<string, () => Promise<void>> = {
          PAYMENT: async () => {
            const details = approval.details || {};
            const extracted = details.extractedData || {};

            const lcData: LCData = {
              Lc_Number: payloadFromClient?.Lc_Number || extracted.lcNumber || '',
              Lc_Amount: payloadFromClient?.Lc_Amount || (extracted.lcAmount?.toString() || '0'),
              Lc_currency: 'INR',
              Lc_expiry: "20250930",
            };
            if (status === "PARTIAL_APPROVED") {
              updateSoDetailsR2R3(orderId, 'X');
            } else {
              updateSoDetailsR2R3(orderId, ' ');
            }
            console.log('Handling PAYMENT approval. Updating SAP SO:', orderId, 'with LC Data:', lcData);
            const sapResponse = await updateSalesOrderLCStrictJSON(orderId, lcData);
            console.log('SAP Update Response:', sapResponse);

            await this.sendEmailForAction(approval);
          },

          LINE_ITEM: async () => {
            const products = approval.details.changedProducts || [];
            console.log('Handling LINE_ITEM approval. Products:', products);

            // Fetch pricing info from API (optional, fallback to dummy if fails)
            let pricingData: any[] = [];
            try {
              const apiRes = await fetch(API_ROUTES.GET_MATERIAL_PRICE_INFO.GET_PRICE);
              const result = await apiRes.json();
              pricingData = Array.isArray(result) ? result : result.data || [];
            } catch (err) {
              console.warn('Failed to fetch material prices, using dummy', err);
              pricingData = dummy.data;
            }
            console.log('pricingData', pricingData);
            for (const product of products) {
              // Prepare pricing element
              const matchedProduct = pricingData?.find((p: any) => p.Material === product.material);
              const pricingElements = matchedProduct
                ? [
                  {
                    ConditionType: matchedProduct.Condition_Type || "ZEWP",
                    ConditionRateValue: product.originalWp?.toString() || "00",
                    ConditionQuantity: "1",
                    ConditionQuantityUnit: "W",
                  },
                  {
                    ConditionType: "ZMDR",
                    ConditionRateValue: product.pricePerWp?.toString() || "0",
                    ConditionQuantity: "1",
                    ConditionQuantityUnit: "W",
                  },
                ]
                : [
                  // Dummy fallback
                  { ConditionType: "ZEWP", ConditionRateValue: product.originalWp?.toString() || "00", ConditionQuantity: "1", ConditionQuantityUnit: "W" },
                  { ConditionType: "ZMDR", ConditionRateValue: product.pricePerWp?.toString() || "0", ConditionQuantity: "1", ConditionQuantityUnit: "W" },
                ];

              const newProducts = approval.details.changedProducts.filter(p => p.isNew);

              for (const product of newProducts) {
                const payload = {
                  soNumber: approval.orderId,
                  salesOrderItem: product.salesOrderItem,
                  material: product.materialCode,
                  requestedQuantity: product.newQuantity,
                  shipFrom: product.shipFrom || "1015",
                  pricingElements: [
                    {
                      ConditionType: "ZEWP",
                      ConditionRateValue: product.originalWp?.toString(),
                      ConditionQuantity: "1",
                      ConditionQuantityUnit: "W",
                    },
                    {
                      ConditionType: "ZMDR",
                      ConditionRateValue: product.pricePerWp?.toString(),
                      ConditionQuantity: "1",
                      ConditionQuantityUnit: "W",
                    },
                  ],
                  // 👇 Log these additional properties if available
                  originalWp: product.originalWp,
                  pricePerWp: product.pricePerWp,
                };

                // ✅ Add detailed debug log
                console.log(
                  `[LINE_ITEM] addLineItemsSoNumber payload for product ${product.materialCode}:`,
                  JSON.stringify(payload, null, 2)
                );

                await addLineItemsSoNumber(payload);

                // Mark it as no longer new
                product.isNew = false;
              }

            }
            approval.details = {
              ...approval.details,
              changedProducts: products,
            };
            approval.status = status; // <-- Important!
            await this.approvalRepo.save(approval);

            console.log(`LINE_ITEM approval ${approval.requestId} marked as ${approval.status}`);
                              if (status === 'APPROVED') {
  console.log(`[ApprovalService] 🧾 Triggering ProformaInvoice generation for LINE_ITEM`);

  const approvalWithRelations = await this.approvalRepo.findOne({
    where: { requestId },
    relations: ['salesOrder'],  // <- important
  });

  if (!approvalWithRelations?.salesOrder) {
    throw new InternalServerErrorException('Cannot generate ProformaInvoice: salesOrder is missing');
  }

  //await this.proformaInvoiceService.generateNewVersion(approvalWithRelations.salesOrder.id.toString(),'LINE_ITEM');
  console.log(`[ApprovalService] ✅ ProformaInvoice generation triggered successfully`);
}

          },


          PRICE_CHANGE: async () => {
            const products = approval.details.changedProducts || [];
            console.log('Handling PRICE_CHANGE approval. Products:', products);

            for (const product of products) {
              try {
                // 1️⃣ Get pricing elements for this SO + item
                const elements = await fetchPricingElements({
                  soNumber: approval.orderId,
                  salesOrderItem: product.salesOrderItem,
                });

                // 2️⃣ Find the ZMDR (or whichever condition type you want to change)
                const target = elements.find((e) => e.type === "ZMDR");
                if (!target) {
                  console.warn(`No ZMDR element found for item ${product.salesOrderItem}`);
                  continue;
                }

                // 3️⃣ Build patch using your service
                await updatePriceElement({
                  soNumber: approval.orderId,
                  salesOrderItem: product.salesOrderItem,
                  step: target.step!,
                  counter: target.counter!,
                  newRate: String(product.pricePerWp),   // frontend passes this
                  newQuantity: '1', // frontend passes this
                });

                console.log(
                  `✅ Price updated for item ${product.salesOrderItem}, Rate: ${product.pricePerWp}, Qty: ${product.newQuantity}`
                );
              } catch (err) {
                console.error(`❌ Failed updating price for item ${product.salesOrderItem}`, err);
                throw new InternalServerErrorException('Failed to update SAP for price change');
              }
            }

            // Save updated approval
            approval.details.changedProducts = products;
            approval.status = status;
            await this.approvalRepo.save(approval);
            console.log('Updated approval after PRICE_CHANGE:', approval);
                        if (status === 'APPROVED') {
  console.log(`[ApprovalService] 🧾 Triggering ProformaInvoice generation for PRICE_CHANGE`);

  const approvalWithRelations = await this.approvalRepo.findOne({
    where: { requestId },
    relations: ['salesOrder'],  // <- important
  });

  if (!approvalWithRelations?.salesOrder) {
    throw new InternalServerErrorException('Cannot generate ProformaInvoice: salesOrder is missing');
  }

//  await this.proformaInvoiceService.generateNewVersion(approvalWithRelations.salesOrder.id.toString(),'PRICE_CHANGE');
  console.log(`[ApprovalService] ✅ ProformaInvoice generation triggered successfully`);
}
        
          },

          /* EXCEPTION: async () => {
 
             if (status === "PARTIAL_APPROVED") {
               updateSoDetailsR2R3(orderId, 'X');
             } else {
               updateSoDetailsR2R3(orderId, ' ');
             }
           },*/
          EXCEPTION: async () => {
            // Update SAP R2/R3 flag
            if (status === "PARTIAL_APPROVED") {
              updateSoDetailsR2R3(orderId, 'X');

              // ✅ Trigger Exceptional Approval 2
              const existingSecondApproval = await this.approvalRepo.findOne({
                where: {
                  orderSplitId: approval.orderSplitId,
                  requestType: 'EXCEPTION',
                  status: 'PENDING',
                },
                order: { createdAt: 'DESC' },
              });

              if (!existingSecondApproval) {
                const secondApproval = this.approvalRepo.create({
                  orderId: approval.orderId,
                  orderSplitId: approval.orderSplitId,
                  requestType: 'EXCEPTION',
                  status: 'PENDING',
                  requestedBy: approval.requestedBy,
                  requestedDate: new Date(),
                  details: approval.details, // copy details
                });

                await this.approvalRepo.save(secondApproval);
                this.logger.log(`Triggered Exceptional Approval 2 for orderSplitId=${approval.orderSplitId}`);
                await this.sendEmailForAction(secondApproval); // notify responsible users
              } else {
                this.logger.log(`Exceptional Approval 2 already exists for orderSplitId=${approval.orderSplitId}`);
              }
            } else {
              updateSoDetailsR2R3(orderId, ' ');
            }
          },

          DELIVERY_EDIT: async () => {
            console.log(requestId);
            console.log(payloadFromClient)
            if (payloadFromClient?.incoterm) {


              console.log("icoterm", payloadFromClient.incoterm);
              await IncotermsClassification({
                IncotermsClassification: payloadFromClient.incoterm,
                SalesOrder: approval.orderId
              })
            }

            if (payloadFromClient?.shipTo) {
              await editShipToParty({
                Customer: payloadFromClient.shipTo,
                SalesOrder: approval.orderId
              })
            }

            await this.approvalRepo.update({ requestId }, { status: 'APPROVED' });
          },
          // In approval.service.ts - update the MAIN_ORDER handler
          MAIN_ORDER: async () => {
            const existingQuote = await this.salesService.getDataPerOrder(orderId);

            // fallback to approval.details.quote_Id if getDataPerOrder returns null
            const quoteIdToUse = existingQuote?.quote_Id || approval.details.quote_Id;

            if (!quoteIdToUse) {
              console.warn(`[MAIN_ORDER] No quote available for orderId ${orderId}`);
              return;
            }

            // ✅ Set the quote status based on approval status
            const quoteStatus = status === 'APPROVED' ? 'Approved' :
              status === 'REJECTED' ? 'Rejected' :
                existingQuote?.status || 'Pending';

            // Build the update payload
            const normalizedQuote: CreateQuoteDto = {
              ...existingQuote,
              quote_Id: quoteIdToUse,
              status: quoteStatus, // ✅ This is the key fix
              document_date: existingQuote?.document_date ? new Date(existingQuote.document_date).toISOString() : undefined,
              production_start_date: existingQuote?.production_start_date ? new Date(existingQuote.production_start_date).toISOString() : undefined,
              dispatch_date: existingQuote?.dispatch_date ? new Date(existingQuote.dispatch_date).toISOString() : undefined,
              production_end_date: existingQuote?.production_end_date ? new Date(existingQuote.production_end_date).toISOString() : undefined,
              requested_delivery_date: existingQuote?.requested_delivery_date ? new Date(existingQuote.requested_delivery_date).toISOString() : undefined,
              valid_from: existingQuote?.valid_from ? new Date(existingQuote.valid_from).toISOString() : undefined,
              valid_to: existingQuote?.valid_to ? new Date(existingQuote.valid_to).toISOString() : undefined,
            };

            const updateData: Partial<CreateSalesDataDto> = { quote: normalizedQuote };
            const updateResponse = await this.salesService.updateSalesData(quoteIdToUse, updateData as CreateSalesDataDto);
            console.log('[MAIN_ORDER] updateSalesData response:', updateResponse);
          },

          CUSTOMER_CREATE: async () => {
            console.log("backend approving", approval.details)
            if (status === "REJECTED" && requestType === "CUSTOMER_CREATE") {

              let customer = await this.customerService.findOne(approval.details.id)
              
              //await this.customerService.save({ ...customer, metadata: { ...customer.metadata, comments: approval.details.comment }, status: "declined" })
            } else {
              let data = await CreateUserDto(approval.details)
              await this.approvalRepo.save({
                ...approval, id: approval.requestId,
                details: { ...approval.details, ...data },
                status: "APPROVED"
              })
              let customer = await this.customerService.findOne(approval.details.id)
              await this.customerService.save({ ...customer, metadata: { ...customer.metadata, ...data }, status: "approved" })
            }

          }




        };


        // Execute the handler if it exists
        if (handlers[requestType]) {
          await handlers[requestType]();


        } else {
          console.log(`No handler defined for requestType: ${approval.requestType}`);
        }
      } else {
        console.log(`Skipping SAP update since status is ${status}`);
      }
    } catch (err) {
      console.error('Error sending update to SAP:', err);
      throw new InternalServerErrorException('Failed to update SAP');
    }

    return approval;
  }
  async getAllApprovals({
    page = 1,
    limit = 10,
  }: {
    page?: number;
    limit?: number;
  } = {}): Promise<{ approvals: ApprovalResponse[]; count: number }> {
    const [approvals, count] = await this.approvalRepo.findAndCount({
      relations: ['salesOrder', 'salesOrder.paymentDetails', 'requestedBy'], // include user
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const statusMap: Record<string, 'Approved' | 'Declined' | 'Pending' | 'Partial Approved'> = {
      APPROVED: 'Approved',
      REJECTED: 'Declined',
      Pending: 'Pending',
      SENT_TO_SAP: 'Approved',
      PARTIAL_APPROVED: 'Partial Approved',
    };

    const formattedApprovals = approvals.map((approval) => {
      const order = approval.salesOrder;

      const customerName =
        approval.customer ||
        order?.billTo ||
        order?.paymentDetails?.[0]?.extractedData?.customerName ||
        approval.details.customerName ||
        'Unknown';

      const orderId = (approval as any).orderId || '';
      const payment = order?.paymentDetails?.[0];
      const extracted = payment?.extractedData || {};

      const orderAmount =
        approval.orderAmount ||
        (order?.totalValue
          ? `¥${Number(order.totalValue).toLocaleString()}`
          : '¥0');

      return {
        id: approval.requestId,
        orderId,
        orderAmount,
        customer: customerName,
        requestType: approval.requestType,
        requestedBy: approval.requestedBy?.email || approval.details.requestedBy || 'Unknown', // ✅ safe access
        requestedDate: approval.requestedDate
          ? new Date(approval.requestedDate).toLocaleDateString('en-GB')
          : '',
        createdAt: approval.createdAt ? approval.createdAt.toISOString() : '', // ✅ Include
        updatedAt: approval.updatedAt ? approval.updatedAt.toISOString() : '',
        status: statusMap[approval.status] ?? 'Pending',
        details: {
          ...approval.details,
          changedProducts: approval.details?.changedProducts?.map((p: any) => ({
            ...p,
            salesOrderItem: p.salesOrderItem || null,
            originalWp: p.originalWp || null, // This should be inside changedProducts
          })) || [],
        },
        paymentDownloadUrl: order?.documents?.[0]?.fileUrl || '',
        orderSplitId: approval.orderSplitId,
        salesPerson: order?.salesPerson || null,

      };
    });
    //  console.log('formattedApprovals',formattedApprovals);
    return { approvals: formattedApprovals, count };
  }

  // src/modules/approval/services/approval.service.ts
  async getApprovalById(requestId: number): Promise<ApprovalResponse | null> {
    const approval = await this.approvalRepo.findOne({
      where: { requestId },
      relations: [
        'salesOrder',
        'salesOrder.paymentDetails',
        'salesOrder.documents', // <-- fetch documents
        'requestedBy',
      ],
    });

    if (!approval) return null;

    const order = approval.salesOrder;

    const payment = order?.paymentDetails?.[0]; // first payment detail
    const extracted = payment?.extractedData || {};

    // Find the payment document (assumes the first document is the payment file)
    // Try to find a payment-related document
    const paymentDoc =
      order?.documents?.find(
        (doc) =>
          doc.fileName.toLowerCase().includes('payment') ||
          doc.fileName.toLowerCase().includes('receipt') ||
          doc.fileName.toLowerCase().includes('lc') ||
          doc.fileName.toLowerCase().includes('bg')
      ) || order?.documents?.[0]; // fallback to first if none matched


    const statusMap: Record<string, 'Approved' | 'Declined' | 'Pending' | 'Partial Approved'> = {
      APPROVED: 'Approved',
      REJECTED: 'Declined',
      Pending: 'Pending',
      PARTIAL_APPROVED: 'Partial Approved',
    };
    // console.log('approval',approval)

    return {
      id: approval.requestId,
      orderId: approval.orderId,
      orderSplitId: approval.orderSplitId,
      opportunityId: approval.opportunityId,
      orderAmount:
        approval.orderAmount ||
        (order?.totalValue
          ? `₹${Number(order.totalValue).toLocaleString('en-GB')}`
          : '₹0'),
      customer:
        approval.customer ||
        order?.billTo ||
        extracted.customerName ||
        'Unknown',
      requestType: approval.requestType,
      requestedBy: approval.requestedBy?.email || 'Unknown',
      requestedDate: approval.requestedDate
        ? new Date(approval.requestedDate).toLocaleDateString('en-GB')
        : '',
      createdAt: approval.createdAt ? approval.createdAt.toISOString() : '', // ✅ Include
      updatedAt: approval.updatedAt ? approval.updatedAt.toISOString() : '', // ✅ Include
      status: statusMap[approval.status] ?? 'Pending',
      details: {
        ...approval.details,
        changedProducts: approval.details?.changedProducts?.map((p: any) => ({
          ...p,
          salesOrderItem: p.salesOrderItem || null,
          originalWp: p.originalWp || null,
        })) || [],
      },

      // Payment details
      paymentRefNo: extracted.paymentRefNo || '',
      paymentMethod: extracted.paymentMethod || '',
      lcNumber: extracted.lcNumber || '',
      lcAmount: extracted.lcAmount || '',
      bgNumber: extracted.bgNumber || '',
      bgAmount: extracted.bgAmount || '',
      validFrom: extracted.validFrom
        ? new Date(extracted.validFrom).toLocaleDateString('en-GB')
        : '',
      validTo: extracted.validTo
        ? new Date(extracted.validTo).toLocaleDateString('en-GB')
        : '',
      paymentDate: extracted.paymentDate
        ? new Date(extracted.paymentDate).toLocaleDateString('en-GB')
        : '',
      paymentDownloadUrl: paymentDoc?.fileUrl || '', // <-- corrected
      /* details: {
         ...approval.details,
         changedProducts: approval.details?.changedProducts?.map((p: any) => ({
           ...p,
           salesOrderItem: p.salesOrderItem || null,
         })) || [],
       },*/

      salesPerson: order?.salesPerson || null,
    };
  }

  // In approval.service.ts - add this method to the ApprovalService class

  /*async updateLineItemQuantity(
    soNumber: string,
    salesOrderItem: string, // optional
    newQuantity: number,
    requestedBy: string,
    orderSplitId: string
  ): Promise<any> {
    try {
      // 1️⃣ Generate salesOrderItem if not provided
      if (!salesOrderItem) {
        salesOrderItem = await this.getNextSalesOrderItem(orderSplitId, soNumber);
      }
  
      // 2️⃣ Check if a LINE_ITEM approval already exists for this salesOrderItem
  const existingApproval = await this.approvalRepo.findOne({
    where: {
      orderSplitId,
      requestType: 'LINE_ITEM',
      
    }
  });
  
      if (existingApproval) {
        this.logger.log(
          `LINE_ITEM approval already exists for salesOrderItem=${salesOrderItem}, skipping DB creation`
        );
  
        // ✅ Directly send to SAP since approval exists
        const sapPayload = {
          SalesOrder: soNumber,
          SalesOrderItem: salesOrderItem,
          RequestedQuantity: newQuantity
        };
        const sapResponse = await EditLineItems(sapPayload);
        this.logger.log(`SAP update response: ${JSON.stringify(sapResponse)}`);
  
        return { existingApproval, sapResponse };
      }
  
      // 3️⃣ Create LINE_ITEM approval in DB
      const approval = this.approvalRepo.create({
        orderId: soNumber,
        orderSplitId,
        requestType: "LINE_ITEM",
        status: "Pending",
        requestedBy: { id: requestedBy } as any,
        requestedDate: new Date(),
        details: {
          changedProducts: [
            {
              salesOrderItem,
              newQuantity,
            },
          ],
        },
      });
  
      await this.approvalRepo.save(approval);
      this.logger.log(`New LINE_ITEM approval created with id=${approval.requestId}`);
  
      // 4️⃣ Send the update to SAP after DB creation
      const sapPayload = {
        SalesOrder: soNumber,
        SalesOrderItem: salesOrderItem,
        RequestedQuantity: newQuantity
      };
      const sapResponse = await EditLineItems(sapPayload);
      this.logger.log(`SAP update response: ${JSON.stringify(sapResponse)}`);
  
      return { approval, sapResponse };
    } catch (error) {
      this.logger.error(`Failed to update line item quantity: ${error.message}`);
      throw new InternalServerErrorException(
        "Failed to create LINE_ITEM approval or update SAP"
      );
    }
  }*/

  /*async updateLineItemQuantity(
    soNumber: string,
    salesOrderItem: string,
    payload: { newQuantity: string; orderSplitId: string; requestedBy?: string,approvalId?: number  }
  ): Promise<any> {
    const { newQuantity, orderSplitId, requestedBy } = payload;
  
    if (!/^\d+$/.test(newQuantity)) {
      throw new Error('newQuantity must be a numeric string');
    }
  
    try {
      let existingApproval = null;
  
      // ✅ Proper DB check with query builder
      try {
        existingApproval = await this.approvalRepo
          .createQueryBuilder('approval')
          .where('approval.orderSplitId = :orderSplitId', { orderSplitId })
          .andWhere('approval.requestType = :type', { type: 'LINE_ITEM' })
          .andWhere(`approval.details->'changedProducts' @> :product`, {
            product: JSON.stringify([{ salesOrderItem }]),
          })
          .getOne();
          console.log('existingApproval',existingApproval);
      } catch (err) {
        this.logger.warn(
          `Skipping DB check for LINE_ITEM ${salesOrderItem}: ${err.message}`
        );
      }
  
      // ✅ Skip SAP if already updated
      if (existingApproval && existingApproval.status === 'SENT_TO_SAP') {
        this.logger.log(
          `SAP update already done for SalesOrderItem ${salesOrderItem}, skipping...`
        );
        return { existingApproval };
      }
  
      // ✅ Build SAP payload
      const sapPayload = {
        SalesOrder: soNumber,
        SalesOrderItem: salesOrderItem,
        RequestedQuantity: newQuantity,
      };
  
      this.logger.log('Payload for SAP quantity update:', sapPayload);
  
      // ✅ Call SAP
      let sapResponse;
      try {
        sapResponse = await EditLineItems(sapPayload);
  
        if (!sapResponse || typeof sapResponse !== 'object') {
          throw new Error(`SAP response is not JSON: ${sapResponse}`);
        }
      } catch (err) {
        this.logger.error(
          `Failed to update LINE_ITEM in SAP for ${soNumber}/${salesOrderItem}: ${err.message}`
        );
        throw new InternalServerErrorException(
          `SAP update failed for SalesOrder ${soNumber}, item ${salesOrderItem}`
        );
      }
  
      // ✅ Update approval if exists
      if (existingApproval) {
        existingApproval.status = 'SENT_TO_SAP';
        await this.approvalRepo.save(existingApproval);
        return { existingApproval, sapResponse };
      } else {
        this.logger.log(
          `LINE_ITEM approval does not exist for ${salesOrderItem}, sent payload directly to SAP`
        );
        return { sapResponse };
      }
    } catch (error) {
      this.logger.error(
        `Failed to update line item quantity: ${error.message}`
      );
      throw new InternalServerErrorException(
        'Failed to create LINE_ITEM approval or update SAP'
      );
    }
  }
  */

  async updateLineItemQuantity(
    soNumber: string,
    salesOrderItem: string,
    payload: { newQuantity: string; orderSplitId: string; requestedId?: number }
  ): Promise<any> {
    const { newQuantity, orderSplitId, requestedId } = payload;

    if (!/^\d+$/.test(newQuantity)) {
      throw new Error('newQuantity must be numeric');
    }

    console.log(`[updateLineItemQuantity] Called for SO: ${soNumber}, Item: ${salesOrderItem}, New Qty: ${newQuantity}, RequestedId: ${requestedId}`);

    // 1️⃣ Find existing approval by requestId
    let approval: Approval | null = null;
    if (requestedId) {
      approval = await this.approvalRepo.findOne({ where: { requestId: requestedId } });
      if (approval) {
        console.log(`[updateLineItemQuantity] Approval fetched by requestedId:`, {
          requestId: approval.requestId,
          status: approval.status,
          requestType: approval.requestType,
          orderSplitId: approval.orderSplitId
        });
      } else {
        console.log(`[updateLineItemQuantity] No approval found for requestedId: ${requestedId}`);
      }
    }

    // 2️⃣ Fallback (optional)
    if (!approval) {
      console.log(`[updateLineItemQuantity] Skipping fallback search, only using requestedId`);
    }

    // 3️⃣ Prepare SAP payload
    const sapPayload = {
      SalesOrder: soNumber,
      SalesOrderItem: salesOrderItem,
      RequestedQuantity: newQuantity
    };
    console.log(`[updateLineItemQuantity] Sending payload to SAP:`, sapPayload);

    const sapResponse = await EditLineItems(sapPayload);
    console.log(`[updateLineItemQuantity] SAP Response:`, sapResponse);

    // 4️⃣ Update approval status in DB
    if (approval) {
      console.log(`[updateLineItemQuantity] Previous approval status: ${approval.status}`);
      approval.status = 'APPROVED';
      const savedApproval = await this.approvalRepo.save(approval);
      console.log(`[updateLineItemQuantity] Updated approval status successfully:`, {
        requestId: savedApproval.requestId,
        newStatus: savedApproval.status
      });
      return { existingApproval: savedApproval, sapResponse };
    }

    // 5️⃣ No approval exists
    console.log(`[updateLineItemQuantity] No approval record found, SAP updated successfully`);
    return { message: 'SAP updated, but no approval record found', sapResponse };
  }

  private async getActionByRequestType(requestType: string) {
    const normalized = requestType.replace(/\s+/g, '_').toUpperCase();
    return await this.approvalRepo.manager
      .getRepository('Action')
      .createQueryBuilder('action')
      .where('UPPER(action.action) = :normalized', { normalized })
      .getOne();
  }


  private async sendEmailForAction(approval: Approval) {
    if (!approval.requestType) return;

    const actions = await this.actionsSercice.getActions();
    this.logger.log(`Available actions: ${JSON.stringify(actions, null, 2)}`);

    let actionToUse: any;

    const normalizedType = approval.requestType.toUpperCase().replace(/\s+/g, '_');

    // Map approval status to action stage index
    const statusStageMap: Record<string, RegExp> = {
      PENDING: new RegExp(`${normalizedType}.*1`, 'i'),
      PARTIAL_APPROVED: new RegExp(`${normalizedType}.*1`, 'i'),
      APPROVED: new RegExp(`${normalizedType}.*2`, 'i'),
    };

    const regex = statusStageMap[approval.status] || new RegExp(normalizedType, 'i');

    actionToUse = actions.find(a => regex.test(a.name));

    if (!actionToUse) {
      this.logger.warn(`No action found for requestType: ${approval.requestType}, status: ${approval.status}`);
      return;
    }

    const config = await this.emailConfigService.getConfig(actionToUse.action);
    if (!(config as any)?.users?.length) return;

    const emails = (config as any)?.users.map(u => u.email);
    const subject = `Approval Notification: ${approval.requestType}`;
    const body = `
Hello,

A new ${approval.requestType} approval has been created.
Order ID: ${approval.orderId}
Amount: ${approval.orderAmount}
Status: ${approval.status}

You can view the details in the portal.
`;

    for (const email of emails) {
      await this.mailService.sendMail({ to: email, subject, text: body });
    }

    this.logger.log(`[Email] Sent for action ${actionToUse.action} to: ${emails.join(', ')}`);
  }



    private async triggerProformaInvoiceUpdate(approval: Approval, requestType: string): Promise<void> {
    try {
      this.logger.log(`🔄 Starting proforma invoice update process for ${requestType} approval`);
      
      if (!approval.orderSplitId) {
        this.logger.warn(`⏭️ Skipping proforma invoice update: No orderSplitId found`);
        return;
      }

      // 1️⃣ Get the latest version data first
      const latestInvoiceData = await this.getLatestVersionData(approval);
      
      if (!latestInvoiceData) {
        this.logger.warn(`⏭️ No existing proforma invoice found to update`);
        return;
      }

      // 2️⃣ Create new version with updated data
      const newInvoice = await this.createNewVersionFromLatest(approval, latestInvoiceData, requestType);
      
      this.logger.log(`✅ Successfully created new proforma invoice version ${newInvoice.version}`);
      
      // 3️⃣ Log the complete process
      await this.logProformaInvoiceProcess(approval, latestInvoiceData, newInvoice, requestType);

    } catch (error) {
      this.logger.error(`❌ Failed to trigger proforma invoice update process:`, error);
      // Don't throw error here to avoid breaking the approval flow
    }
  }

  /**
   * Get latest version data for proforma invoice
   */
  private async getLatestVersionData(approval: Approval): Promise<any> {
    try {
      this.logger.log(`📋 Getting latest proforma invoice data for orderSplitId: ${approval.orderSplitId}`);
      
      // Get the latest proforma invoice
      const latestInvoice = await this.proformaInvoiceService.getLatestBySplitOrder(approval.orderSplitId);
      
      if (!latestInvoice) {
        this.logger.warn(`📋 No existing proforma invoice found for orderSplitId: ${approval.orderSplitId}`);
        return null;
      }

      this.logger.log(`📋 Found latest proforma invoice version ${latestInvoice.version}`);
      
      // Extract and prepare the data for new version
      const latestData = {
        invoiceData: latestInvoice.invoiceData,
        splitOrderId: latestInvoice.splitOrderId,
        opportunityId: latestInvoice.opportunityId,
        createdBy: latestInvoice.createdBy,
        // Include any other relevant data from the latest invoice
      };

      // ✅ Apply approval-specific updates to the data
      const updatedData = await this.applyApprovalUpdatesToInvoiceData(latestData, approval);
      
      return updatedData;

    } catch (error) {
      this.logger.error(`❌ Failed to get latest version data:`, error);
      return null;
    }
  }


  private calculateProductTotal(quantity: number, pricePerUnit: number): number {
    return quantity * pricePerUnit;
  }


  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  }

  /**
   * Convert number to words (simplified version)
   */
  private numberToWords(num: number): string {
    // Implement your number to words logic here
    // This is a simplified version - you might want to use a proper library
    return `Rupees ${num.toFixed(2)} Only`;
  }

 
  private async createNewVersionFromLatest(
    approval: Approval, 
    latestData: any, 
    requestType: string
  ): Promise<any> {
    try {
      this.logger.log(`🔄 Creating new proforma invoice version from latest data`);

      const createDto: CreateProformaInvoiceDto = {
        splitOrderId: latestData.splitOrderId,
        opportunityId: latestData.opportunityId,
        createdBy: latestData.createdBy,
        invoiceData: latestData.invoiceData,
        // Include any other required fields from latestData
      };

      // Use the existing generateNewVersion method but with our updated data
      const newInvoice = await this.proformaInvoiceService.generateNewVersionWithData(
        latestData.splitOrderId,
        `Approval_${requestType}_${approval.requestId}`,
        createDto
      );

      return newInvoice;

    } catch (error) {
      this.logger.error(`❌ Failed to create new version from latest data:`, error);
      throw error;
    }
  }


  private async logProformaInvoiceProcess(
    approval: Approval, 
    latestData: any, 
    newInvoice: any, 
    requestType: string
  ): Promise<void> {
    const processLog = {
      timestamp: new Date().toISOString(),
      process: 'PROFORMA_INVOICE_UPDATE',
      trigger: {
        approvalRequestId: approval.requestId,
        approvalType: approval.requestType,
        orderId: approval.orderId,
        orderSplitId: approval.orderSplitId,
        status: approval.status
      },
      source: {
        latestVersion: latestData?.version || 'unknown',
        splitOrderId: latestData?.splitOrderId
      },
      result: {
        newVersion: newInvoice.version,
        newInvoiceId: newInvoice.id,
        generatedAt: newInvoice.createdAt
      },
      metadata: {
        productsCount: newInvoice.invoiceData?.productDetails?.length || 0,
        totalAmount: newInvoice.invoiceData?.totalAmount
      }
    };

    this.logger.log(`📋 Proforma Invoice Process Complete: ${JSON.stringify(processLog, null, 2)}`);
  }


  private async updateProductDetailsForLineItems(
  existingProducts: any[], 
  changedProducts: any[]
): Promise<any[]> {
  this.logger.log(`🔄 Updating product details for ${changedProducts.length} changed products`);
  
  // Create a copy of existing products to avoid mutation
  const updatedProducts = [...existingProducts];
  
  changedProducts.forEach(changedProduct => {
    this.logger.log(`📦 Processing changed product: ${changedProduct.materialCode}`);
    
    // Try to find existing product by material code
    const existingIndex = updatedProducts.findIndex(
      p => p.materialCode === changedProduct.materialCode || 
           p.material === changedProduct.materialCode
    );
    
    if (existingIndex !== -1) {
      // ✅ Update existing product with ALL relevant fields
      const existingProduct = updatedProducts[existingIndex];
      updatedProducts[existingIndex] = {
        ...existingProduct,
        quantity: changedProduct.newQuantity || changedProduct.quantity || existingProduct.quantity,
        newQuantity: changedProduct.newQuantity,
        pricePerUnit: changedProduct.pricePerWp || changedProduct.pricePerUnit || existingProduct.pricePerUnit,
        pricePerWp: changedProduct.pricePerWp,
        totalAmount: this.calculateProductTotal(
          changedProduct.newQuantity || changedProduct.quantity || existingProduct.quantity,
          changedProduct.pricePerWp || changedProduct.pricePerUnit || existingProduct.pricePerUnit
        ),
        // Preserve other important fields
        materialDescription: changedProduct.description || existingProduct.materialDescription,
        material: changedProduct.materialCode || existingProduct.material,
        hsnCode: existingProduct.hsnCode || '85414300',
        unit: existingProduct.unit || 'Nos'
      };
      
      this.logger.log(`✅ Updated existing product: ${changedProduct.materialCode}`);
    } else if (changedProduct.isNew) {
      // ✅ Add new product with complete structure
      const newProduct = {
        materialCode: changedProduct.materialCode,
        material: changedProduct.materialCode,
        materialDescription: changedProduct.description || `Product ${changedProduct.materialCode}`,
        hsnCode: '85414300',
        pricePerModule: changedProduct.pricePerWp || 0,
        pricePerUnit: changedProduct.pricePerWp || 0,
        pricePerWp: changedProduct.pricePerWp,
        quantity: changedProduct.newQuantity || changedProduct.quantity || 0,
        newQuantity: changedProduct.newQuantity,
        unit: 'Nos',
        value: this.calculateProductTotal(
          changedProduct.newQuantity || changedProduct.quantity || 0,
          changedProduct.pricePerWp || 0
        ),
        totalAmount: this.calculateProductTotal(
          changedProduct.newQuantity || changedProduct.quantity || 0,
          changedProduct.pricePerWp || 0
        ),
        isNew: true
      };
      
      updatedProducts.push(newProduct);
      this.logger.log(`✅ Added new product: ${changedProduct.materialCode}`);
    } else {
      this.logger.warn(`⚠️ Product not found and not marked as new: ${changedProduct.materialCode}`);
    }
  });

  this.logger.log(`📊 Final product count: ${updatedProducts.length}`);
  return updatedProducts;
}


private async updatePricingForPriceChange(
  existingProducts: any[], 
  changedProducts: any[]
): Promise<any[]> {
  this.logger.log(`🔄 Updating pricing for ${changedProducts.length} changed products`);
  
  const updatedProducts = [...existingProducts];
  
  changedProducts.forEach(changedProduct => {
    this.logger.log(`💰 Processing price change for: ${changedProduct.materialCode}`);
    
    // Try multiple possible field names for material code matching
    const existingIndex = updatedProducts.findIndex(
      p => p.materialCode === changedProduct.materialCode ||
           p.material === changedProduct.materialCode ||
           (p.materialDescription && changedProduct.description && 
            p.materialDescription.includes(changedProduct.description))
    );
    
    if (existingIndex !== -1) {
      // ✅ Update pricing for existing product with ALL relevant fields
      const existingProduct = updatedProducts[existingIndex];
      const newPrice = changedProduct.pricePerWp || changedProduct.pricePerUnit;
      const quantity = existingProduct.quantity || existingProduct.newQuantity || 0;
      
      updatedProducts[existingIndex] = {
        ...existingProduct,
        pricePerModule: newPrice,
        pricePerUnit: newPrice,
        pricePerWp: newPrice,
        value: this.calculateProductTotal(quantity, newPrice),
        totalAmount: this.calculateProductTotal(quantity, newPrice)
      };
      
      this.logger.log(`✅ Updated pricing for: ${changedProduct.materialCode}, New Price: ${newPrice}`);
    } else {
      this.logger.warn(`⚠️ Product not found for price update: ${changedProduct.materialCode}`);
    }
  });

  return updatedProducts;
}

private async applyApprovalUpdatesToInvoiceData(invoiceData: any, approval: Approval): Promise<any> {
  try {
    const updatedData = { ...invoiceData };
    const requestType = approval.requestType?.replace(/\s+/g, '_').toUpperCase();
    
    this.logger.log(`🔄 Applying ${requestType} updates to invoice data`);
    this.logger.log(`📊 Current products count: ${updatedData.invoiceData?.items?.length || updatedData.invoiceData?.productDetails?.length || 0}`);

    switch (requestType) {
      case 'LINE_ITEM':
        if (approval.details?.changedProducts) {
          this.logger.log(`📦 Processing ${approval.details.changedProducts.length} LINE_ITEM changes`);
          
          // Handle both items and productDetails arrays
          if (updatedData.invoiceData.items && updatedData.invoiceData.items.length > 0) {
            updatedData.invoiceData.items = await this.updateProductDetailsForLineItems(
              updatedData.invoiceData.items,
              approval.details.changedProducts
            );
          }
          
          if (updatedData.invoiceData.productDetails && updatedData.invoiceData.productDetails.length > 0) {
            updatedData.invoiceData.productDetails = await this.updateProductDetailsForLineItems(
              updatedData.invoiceData.productDetails,
              approval.details.changedProducts
            );
          }
          
          // If no existing products, create from changed products
          if ((!updatedData.invoiceData.items || updatedData.invoiceData.items.length === 0) && 
              (!updatedData.invoiceData.productDetails || updatedData.invoiceData.productDetails.length === 0)) {
            updatedData.invoiceData.items = await this.updateProductDetailsForLineItems(
              [],
              approval.details.changedProducts
            );
          }
        }
        break;

      case 'PRICE_CHANGE':
        if (approval.details?.changedProducts) {
          this.logger.log(`💰 Processing ${approval.details.changedProducts.length} PRICE_CHANGE updates`);
          
          if (updatedData.invoiceData.items && updatedData.invoiceData.items.length > 0) {
            updatedData.invoiceData.items = await this.updatePricingForPriceChange(
              updatedData.invoiceData.items,
              approval.details.changedProducts
            );
          }
          
          if (updatedData.invoiceData.productDetails && updatedData.invoiceData.productDetails.length > 0) {
            updatedData.invoiceData.productDetails = await this.updatePricingForPriceChange(
              updatedData.invoiceData.productDetails,
              approval.details.changedProducts
            );
          }
        }
        break;
    }

    // Update totals and calculations
    updatedData.invoiceData = this.recalculateInvoiceTotals(updatedData.invoiceData);
    
    this.logger.log(`✅ Successfully applied ${requestType} updates to invoice data`);
    this.logger.log(`📊 Final products count: ${updatedData.invoiceData?.items?.length || updatedData.invoiceData?.productDetails?.length || 0}`);
    
    return updatedData;

  } catch (error) {
    this.logger.error(`❌ Failed to apply approval updates to invoice data:`, error);
    return invoiceData; // Return original data if update fails
  }
}


private recalculateInvoiceTotals(invoiceData: any): any {
  // Use items array if available, otherwise use productDetails
  const productDetails = invoiceData.items || invoiceData.productDetails || [];
  
  this.logger.log(`🧮 Recalculating totals for ${productDetails.length} products`);
  
  const subtotal = productDetails.reduce((sum: number, product: any) => {
    const productTotal = product.totalAmount || product.value || 0;
    return sum + productTotal;
  }, 0);
  
  // Apply taxes, discounts, etc. as per your business logic
  const taxRate = 0.18; // Example: 18% GST
  const taxAmount = subtotal * taxRate;
  const totalAmount = subtotal + taxAmount;

  const recalculatedData = {
    ...invoiceData,
    subtotal: this.formatCurrency(subtotal),
    taxAmount: this.formatCurrency(taxAmount),
    totalAmount: this.formatCurrency(totalAmount),
    totalAmountInWords: this.numberToWords(totalAmount),
    // Ensure both items and productDetails arrays are consistent
    items: productDetails,
    productDetails: productDetails
  };

  this.logger.log(`🧮 Recalculation complete - Subtotal: ${subtotal}, Total: ${totalAmount}`);
  
  return recalculatedData;
}
}
