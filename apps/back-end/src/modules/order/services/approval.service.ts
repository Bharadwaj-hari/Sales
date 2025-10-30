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
import { ActionsService } from '../services/actions.service'
import { ProformaInvoiceService } from '../services/performa-invoice.service';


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
  paymentDownloadUrl?: string;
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

interface EmailConfiguration {
  action: string;
  levels?: {
    id: string;
    name: string;
    users?: { email: string }[];
  }[];
}

@Injectable()
export class ApprovalService {
  private readonly logger = new Logger(ApprovalService.name);

  constructor(
    @InjectRepository(Approval)
    private approvalRepo: Repository<Approval>,
    private salesService: SalesService,
    private emailConfigService: EmailConfigService,
    private mailService: MailService,
    private actionsService: ActionsService,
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
        ? ({ id: dto.requestedBy } as any)
        : undefined,
      requestedDate: new Date(),
    });

    if (dto.orderSplitId) {
      const docs = await this.approvalRepo.manager.find(Document, {
        where: { orderSplit: { id: dto.orderSplitId } },
        order: { uploadedAt: 'DESC' },
      });

      if (dto.details) {
        approval.details = {
          ...(dto.details || {}),
          subOrder: {
            ...(dto.details.subOrder || {}),
            products: dto.details.subOrder?.products || [],
          },
        };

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
        if (product.isNew) {
          const nextItem = await this.getNextSalesOrderItem(dto.orderSplitId, dto.orderId);
          product.salesOrderItem = nextItem;
        }
        updatedProducts.push(product);
      }

      approval.details.changedProducts = updatedProducts;
    }

    const savedApproval = await this.approvalRepo.save(approval);
    console.log('savedApproval',savedApproval);
     const approvalWithRelations = await this.approvalRepo.findOne({
    where: { requestId: savedApproval.requestId },
    relations: ['requestedBy'] // This ensures the full UserEntity is loaded
  });

  if (!approvalWithRelations) {
    throw new InternalServerErrorException('Failed to load approval after creation');
  }

  console.log('approvalWithRelations', approvalWithRelations);


    // Send notification to requester
   if (approvalWithRelations.requestedBy?.email) {
    await this.mailService.sendMail({
      to: approvalWithRelations.requestedBy.email,
      subject: `Approval Notification: ${approvalWithRelations.requestType}`,
      template: Template.approval,
      dynamicData: this.buildEmailDynamicData(approvalWithRelations, approvalWithRelations.requestedBy.email),
    });
  }

    // Send email to Level 1 users when approval is created
    await this.sendEmailForAction(approvalWithRelations, 'PENDING');

  return approvalWithRelations;
  }

  async getApprovalsForOrder(orderSplitId: string) {
    const approvals = await this.approvalRepo.find({
      where: { orderSplitId },
      order: { createdAt: 'DESC' },
      relations: ['requestedBy'],
    });

    return approvals.map((approval) => ({
      id: approval.displayCode,
      orderId: approval.orderId,
      orderAmount: approval.orderAmount,
      customer: approval.customer,
      requestType: approval.requestType,
      requestedBy: approval.requestedBy?.email || '',
      requestedDate: approval.requestedDate,
      createdAt: approval.createdAt ? approval.createdAt.toISOString() : '',
      updatedAt: approval.updatedAt ? approval.updatedAt.toISOString() : '',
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
        .setLock("pessimistic_write");

      if (salesOrderId) {
        qb.where("approval.orderId = :salesOrderId", { salesOrderId });
      } else {
        qb.where("approval.orderSplitId = :orderSplitId", { orderSplitId });
      }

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
    const approval = await this.approvalRepo.findOne({ where: { requestId } });

    if (!approval) throw new NotFoundException(`Approval with requestId ${requestId} not found`);

    // Handle approval status logic

 // Store previous status BEFORE updating
const previousStatus = approval.status;

// Update status in approval
approval.status = status;
const updatedApproval = await this.approvalRepo.save(approval);
console.log(`Status updated in DB: ${updatedApproval.status}`);
await this.salesService.syncApprovalStatusToQuote(requestId);

// --- Trigger ProformaInvoice for LINE_ITEM or PRICE_CHANGE only when transitioning from Pending → Approved ---




    const requestType = approval.requestType?.replace(/\s+/g, '_').toUpperCase();
    console.log('Normalized requestType:', requestType);

    try {
      if (status === 'APPROVED' || requestType === 'EXCEPTION' || status === 'PARTIAL_APPROVED') {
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

  // --- Handle 2-step approval like EXCEPTION ---
  if (previousStatus !== "PARTIAL_APPROVED" && status === "APPROVED") {
    // First click → move to partial
    approval.status = "PARTIAL_APPROVED";
    await this.approvalRepo.save(approval);

    await updateSoDetailsR2R3(orderId, 'X');
    await this.sendEmailForAction(approval, 'PARTIAL_APPROVED');

    this.logger.log(`PAYMENT request partially approved (first click). SAP updated, Level 2 notified.`);
    return;
  }

  if (previousStatus === "PARTIAL_APPROVED" && status === "APPROVED") {
    // Second click → finalize
    approval.status = "APPROVED";
    await this.approvalRepo.save(approval);

    await updateSoDetailsR2R3(orderId, ' ');
    console.log('Handling PAYMENT approval. Updating SAP SO:', orderId, 'with LC Data:', lcData);

    const sapResponse = await updateSalesOrderLCStrictJSON(orderId, lcData);
    console.log('SAP Update Response:', sapResponse);

    await this.sendEmailForAction(approval, 'APPROVED');

    this.logger.log(`PAYMENT request fully approved (second click). Final approval done.`);
    return;
  }

  // Fallback (e.g., rejected)
  approval.status = status;
  await this.approvalRepo.save(approval);
  await this.sendEmailForAction(approval, status);
},

          LINE_ITEM: async () => {
            const products = approval.details.changedProducts || [];
            console.log('Handling LINE_ITEM approval. Products:', products);

            let pricingData: any[] = [];
            try {
              const apiRes = await fetch(API_ROUTES.GET_MATERIAL_PRICE_INFO.GET_PRICE);
              const result = await apiRes.json();
              pricingData = Array.isArray(result) ? result : result.data || [];
            } catch (err) {
              console.warn('Failed to fetch material prices, using dummy', err);
              pricingData = dummy.data;
            }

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
                originalWp: product.originalWp,
                pricePerWp: product.pricePerWp,
              };

              console.log(
                `[LINE_ITEM] addLineItemsSoNumber payload for product ${product.materialCode}:`,
                JSON.stringify(payload, null, 2)
              );

              await addLineItemsSoNumber(payload);
              product.isNew = false;
            }

            approval.details = {
              ...approval.details,
              changedProducts: products,
            };
            approval.status = status;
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

  await this.proformaInvoiceService.generateNewVersion(
    approvalWithRelations.salesOrder.id.toString(),
    'LINE_ITEM'
  );
  console.log(`[ApprovalService] ✅ ProformaInvoice generation triggered successfully`);
}

    
            
            // Send email for LINE_ITEM approval
            await this.sendEmailForAction(approval, status);
          },

          PRICE_CHANGE: async () => {
            const products = approval.details.changedProducts || [];
            console.log('Handling PRICE_CHANGE approval. Products:', products);

            for (const product of products) {
              try {
                const elements = await fetchPricingElements({
                  soNumber: approval.orderId,
                  salesOrderItem: product.salesOrderItem,
                });

                const target = elements.find((e) => e.type === "ZMDR");
                if (!target) {
                  console.warn(`No ZMDR element found for item ${product.salesOrderItem}`);
                  continue;
                }

                await updatePriceElement({
                  soNumber: approval.orderId,
                  salesOrderItem: product.salesOrderItem,
                  step: target.step!,
                  counter: target.counter!,
                  newRate: String(product.pricePerWp),
                  newQuantity: '1',
                });

                console.log(
                  `✅ Price updated for item ${product.salesOrderItem}, Rate: ${product.pricePerWp}, Qty: ${product.newQuantity}`
                );
              } catch (err) {
                console.error(`❌ Failed updating price for item ${product.salesOrderItem}`, err);
                throw new InternalServerErrorException('Failed to update SAP for price change');
              }
            }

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

  await this.proformaInvoiceService.generateNewVersion(
    approvalWithRelations.salesOrder.id.toString(),
    'PRICE_CHANGE'
  );
  console.log(`[ApprovalService] ✅ ProformaInvoice generation triggered successfully`);
}
            // Send email for PRICE_CHANGE approval
            await this.sendEmailForAction(approval, status);
          },

EXCEPTION: async () => {
  // Use the previous status (before overwrite)
  if (previousStatus !== "PARTIAL_APPROVED" && status === "APPROVED") {
    // first approval click
    approval.status = "PARTIAL_APPROVED";
    await this.approvalRepo.save(approval);

    await updateSoDetailsR2R3(orderId, 'X');
    await this.sendEmailForAction(approval, 'PARTIAL_APPROVED');

    this.logger.log(`EXCEPTION request partially approved (first click). SAP updated, Level 2 notified.`);
    return;
  }

  if (previousStatus === "PARTIAL_APPROVED" && status === "APPROVED") {
    // second click — finalize approval
    approval.status = "APPROVED";
    await this.approvalRepo.save(approval);

    await updateSoDetailsR2R3(orderId, ' ');
    await this.sendEmailForAction(approval, 'APPROVED');

    this.logger.log(`EXCEPTION request fully approved (second click). Final approval done.`);
    return;
  }

  // Fallback (e.g., rejected)
  approval.status = status;
  await this.approvalRepo.save(approval);
  await this.sendEmailForAction(approval, status);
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
            
            // Send email for DELIVERY_EDIT approval
            await this.sendEmailForAction(approval, status);
          },

          MAIN_ORDER: async () => {
            const existingQuote = await this.salesService.getDataPerOrder(orderId);
            const quoteIdToUse = existingQuote?.quote_Id || approval.details.quote_Id;

            if (!quoteIdToUse) {
              console.warn(`[MAIN_ORDER] No quote available for orderId ${orderId}`);
              return;
            }

            const quoteStatus = status === 'APPROVED' ? 'Approved' :
              status === 'REJECTED' ? 'Rejected' :
                existingQuote?.status || 'Pending';

            const normalizedQuote: CreateQuoteDto = {
              ...existingQuote,
              quote_Id: quoteIdToUse,
              status: quoteStatus,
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
            
            // Send email for MAIN_ORDER approval
            await this.sendEmailForAction(approval, status);
          },
        };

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

    const refreshedApproval = await this.approvalRepo.findOne({
    where: { requestId },
    relations: [
      'salesOrder', 
      'salesOrder.paymentDetails', 
      'salesOrder.documents', 
      'requestedBy'
    ],
  });

  
console.log('refreshedApproval',refreshedApproval);
 return this.getApprovalById(requestId);
  }

  async getAllApprovals({
    page = 1,
    limit = 10,
  }: {
    page?: number;
    limit?: number;
  } = {}): Promise<{ approvals: ApprovalResponse[]; count: number }> {
    const [approvals, count] = await this.approvalRepo.findAndCount({
      relations: ['salesOrder', 'salesOrder.paymentDetails', 'requestedBy'],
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
        requestedBy: approval.requestedBy?.email || 'Unknown',
        requestedDate: approval.requestedDate
          ? new Date(approval.requestedDate).toLocaleDateString('en-GB')
          : '',
        createdAt: approval.createdAt ? approval.createdAt.toISOString() : '',
        updatedAt: approval.updatedAt ? approval.updatedAt.toISOString() : '',
        status: statusMap[approval.status] ?? 'Pending',
        details: {
          ...approval.details,
          changedProducts: approval.details?.changedProducts?.map((p: any) => ({
            ...p,
            salesOrderItem: p.salesOrderItem || null,
            originalWp: p.originalWp || null,
          })) || [],
        },
        paymentDownloadUrl: order?.documents?.[0]?.fileUrl || '',
        orderSplitId: approval.orderSplitId,
        salesPerson: order?.salesPerson || null,
      };
    });

    return { approvals: formattedApprovals, count };
  }

  async getApprovalById(requestId: number): Promise<ApprovalResponse | null> {
    const approval = await this.approvalRepo.findOne({
      where: { requestId },
      relations: [
        'salesOrder',
        'salesOrder.paymentDetails',
        'salesOrder.documents',
        'requestedBy',
      ],
    });

    if (!approval) return null;

    const order = approval.salesOrder;
    const payment = order?.paymentDetails?.[0];
    const extracted = payment?.extractedData || {};

    const paymentDoc =
      order?.documents?.find(
        (doc) =>
          doc.fileName.toLowerCase().includes('payment') ||
          doc.fileName.toLowerCase().includes('receipt') ||
          doc.fileName.toLowerCase().includes('lc') ||
          doc.fileName.toLowerCase().includes('bg')
      ) || order?.documents?.[0];

    const statusMap: Record<string, 'Approved' | 'Declined' | 'Pending' | 'Partial Approved'> = {
      APPROVED: 'Approved',
      REJECTED: 'Declined',
      Pending: 'Pending',
      PARTIAL_APPROVED: 'Partial Approved',
    };

     const salesPerson = 
    order?.salesPerson || 
    approval.details?.salesPerson || 
    approval.details?.masterOrder?.salesPerson || 
    'N/A';

    console.log('salesPerson',salesPerson);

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
      createdAt: approval.createdAt ? approval.createdAt.toISOString() : '',
      updatedAt: approval.updatedAt ? approval.updatedAt.toISOString() : '',
      status: statusMap[approval.status] ?? 'Pending',
      details: {
        ...approval.details,
        changedProducts: approval.details?.changedProducts?.map((p: any) => ({
          ...p,
          salesOrderItem: p.salesOrderItem || null,
          originalWp: p.originalWp || null,
        })) || [],
      },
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
      paymentDownloadUrl: paymentDoc?.fileUrl || '',
      salesPerson: salesPerson,
    };
  }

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

    const sapPayload = {
      SalesOrder: soNumber,
      SalesOrderItem: salesOrderItem,
      RequestedQuantity: newQuantity
    };
    console.log(`[updateLineItemQuantity] Sending payload to SAP:`, sapPayload);

    const sapResponse = await EditLineItems(sapPayload);
    console.log(`[updateLineItemQuantity] SAP Response:`, sapResponse);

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

    console.log(`[updateLineItemQuantity] No approval record found, SAP updated successfully`);
    return { message: 'SAP updated, but no approval record found', sapResponse };
  }

  // ========== EMAIL MANAGEMENT METHODS ==========

private async getUsersForApprovalLevel(action: string, levelNumber: number): Promise<{ email: string }[]> {
  const normalizedAction = this.normalizeActionForEmailConfig(action);
  const emailConfig = await this.emailConfigService.findByAction(normalizedAction);

  if (!emailConfig?.levels?.length) {
    return [];
  }

  const levelName = `Level ${levelNumber}`;
  const level = emailConfig.levels.find(l => l.name === levelName);
  
  if (!level?.users?.length) {
    return [];
  }

  // Remove duplicate emails
  const uniqueUsers = Array.from(
    new Map(level.users.map(u => [u.email, u])).values()
  );

  return uniqueUsers.map(u => ({ email: u.email }));
}

  private normalizeActionForEmailConfig(action: string): string {
    const actionMap: Record<string, string> = {
      'EXCEPTION': 'Exception',
      'PAYMENT': 'Payment',
      'LINE_ITEM': 'Line Item',
      'PRICE_CHANGE': 'Price Change',
      'DELIVERY_EDIT': 'Delivery Edit',
    };

    const normalized = action.replace(/\s+/g, '_').toUpperCase();
    return actionMap[normalized] || action;
  }

  private getTemplateForApprovalType(requestType: string, status?: string): Template {
    const normalizedType = requestType.replace(/\s+/g, '_').toUpperCase();

    const templateMap: Record<string, Template> = {
      'EXCEPTION': Template.exceptionApproval,
      'PAYMENT': Template.paymentApproval,
      'LINE_ITEM': Template.lineItemApproval,
      'PRICE_CHANGE': Template.priceChangeApproval,
      'DELIVERY_EDIT': Template.deliveryEditApproval,
    };

    return templateMap[normalizedType] || Template.approval;
  }

  private getEmailSubject(approval: Approval, status?: string): string {
    const normalizedType = approval.requestType.replace(/\s+/g, '_').toUpperCase();

    if (normalizedType === 'EXCEPTION') {
      if (status === 'PARTIAL_APPROVED') {
        return `Exception Approval Required – SO #${approval.orderId}`;
      } else if (status === 'APPROVED') {
        return `Exception Approved – SO #${approval.orderId}`;
      } else if (status === 'REJECTED') {
        return `Exception Rejected – SO #${approval.orderId}`;
      }
      return `Exception Approval Required – SO #${approval.orderId}`;
    }

    const subjectMap: Record<string, string> = {
      'PAYMENT': 'Payment Approval Required',
      'LINE_ITEM': 'Line Item Change Approval Required',
      'PRICE_CHANGE': 'Price Change Approval Required',
      'DELIVERY_EDIT': 'Delivery Edit Approval Required',
    };

    const baseSubject = subjectMap[normalizedType] || 'Approval Required';
    return `${baseSubject} – SO #${approval.orderId}`;
  }

  private buildEmailDynamicData(approval: Approval, userEmail: string): any {
    const baseData = {
      name: userEmail.split('@')[0],
      requestType: approval.requestType,
      orderId: approval.orderId,
      orderAmount: approval.orderAmount,
      status: approval.status,
      customer: approval.customer,
      requestedBy: approval.requestedBy?.email || 'Unknown',
      requestedOn: approval.requestedDate ? new Date(approval.requestedDate).toLocaleDateString('en-GB') : 'Unknown',
      displayCode: approval.displayCode,
    };

    const normalizedType = approval.requestType.replace(/\s+/g, '_').toUpperCase();

    if (normalizedType === 'EXCEPTION') {
      return {
        ...baseData,
        SO_Number: approval.orderId,
        Customer_Name: approval.customer,
        Requested_By: approval.requestedBy?.email || 'Unknown',
        Requested_On: approval.requestedDate ? new Date(approval.requestedDate).toLocaleDateString('en-GB') : 'Unknown',
        Approver_Name: userEmail.split('@')[0],
        paymentDetails: approval.details?.payment || {},
        deliveryDetails: approval.details?.delivery || {},
        subOrderDetails: approval.details?.subOrder || {},
        masterOrderDetails: approval.details?.masterOrder || {},
      };
    }

    if (normalizedType === 'LINE_ITEM' || normalizedType === 'PRICE_CHANGE') {
       const changedProducts = (approval.details?.changedProducts || []).map(product => ({
    ...product,
    remarks: product.reason || '', // Add remarks field for template
  }));
      return {
        ...baseData,
        changedProducts: changedProducts,
      };
    }

    if (normalizedType === 'PAYMENT') {
      return {
        ...baseData,
        paymentDetails: approval.details?.payment || approval.details?.extractedData || {},
      };
    }

    return baseData;
  }

private async sendEmailForAction(approval: Approval, status?: string) {
  if (!approval.requestType) {
    this.logger.warn('No requestType found for approval, skipping email');
    return;
  }

  const normalizedType = approval.requestType.replace(/\s+/g, '_').toUpperCase();
  let levelNumber = 1;
  let targetUsers: { email: string }[] = [];

  // Determine which level users to send emails to based on action type and status
  if (normalizedType === 'EXCEPTION') {
    if (status === 'PENDING') {
      // Check if this is the first or second approval
      const existingApprovals = await this.approvalRepo.find({
        where: {
          orderSplitId: approval.orderSplitId,
          requestType: 'EXCEPTION',
           status: 'Pending' 
        },
        order: { createdAt: 'ASC' }
      });
 this.logger.log(`Found ${existingApprovals.length} PENDING EXCEPTION approvals for orderSplitId=${approval.orderSplitId}`);
      levelNumber = existingApprovals.length === 1 ? 1 : 2;
         this.logger.log(`Sending EXCEPTION ${status} email to Level ${levelNumber} users`);
      
      // Get ONLY the users assigned to this specific level
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending EXCEPTION ${status} email to ${targetUsers.length} Level ${levelNumber} users`);
    } else if (status === 'PARTIAL_APPROVED') {
      levelNumber = 2;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending EXCEPTION PARTIAL_APPROVED email to ${targetUsers.length} Level 2 users`);
    } else if (status === 'APPROVED' || status === 'REJECTED') {
      levelNumber = 3;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending EXCEPTION ${status} email to ${targetUsers.length} Level 3 users`);
    }
  } 
  else if (normalizedType === 'PAYMENT') {
    if (status === 'PENDING') {
      levelNumber = 1;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending PAYMENT PENDING email to ${targetUsers.length} Level 1 users`);
    } else if (status === 'PARTIAL_APPROVED') {
      levelNumber = 2;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending PAYMENT PARTIAL_APPROVED email to ${targetUsers.length} Level 2 users`);
    } else if (status === 'APPROVED' || status === 'REJECTED') {
      levelNumber = 3;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending PAYMENT ${status} email to ${targetUsers.length} Level 3 users`);
    }
  }
  // For other approval types (LINE_ITEM, PRICE_CHANGE, DELIVERY_EDIT, etc.)
  else {
    if (status === 'PENDING') {
      levelNumber = 1;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending ${normalizedType} PENDING email to ${targetUsers.length} Level 1 users`);
    } else if (status === 'PARTIAL_APPROVED') {
      levelNumber = 2;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending ${normalizedType} PARTIAL_APPROVED email to ${targetUsers.length} Level 2 users`);
    } else if (status === 'APPROVED' || status === 'REJECTED') {
      levelNumber = 3;
      targetUsers = await this.getUsersForApprovalLevel(approval.requestType, levelNumber);
      this.logger.log(`Sending ${normalizedType} ${status} email to ${targetUsers.length} Level 3 users`);
    }
  }

  // If no users found for the determined level, apply fallback logic
  if (targetUsers.length === 0) {
    // For APPROVED/REJECTED status with no Level 3 users, just log and return (no email needed)
    if ((status === 'APPROVED' || status === 'REJECTED') && levelNumber === 3) {
      this.logger.log(`No Level 3 users configured for ${approval.requestType} ${status}. No email sent.`);
      return;
    }
    
    // For PENDING/PARTIAL_APPROVED with no users, try Level 1 as fallback
    if (status === 'PENDING' || status === 'PARTIAL_APPROVED') {
      this.logger.warn(`No users found for Level ${levelNumber}, trying Level 1 as fallback`);
      const fallbackUsers = await this.getUsersForApprovalLevel(approval.requestType, 1);
      
      if (fallbackUsers.length === 0) {
        this.logger.warn(`No users found at any level for ${approval.requestType} ${status}. No email sent.`);
        return;
      }
      
      // Use fallback users
      await this.sendEmailsToUsers(approval, status, fallbackUsers, 1);
      return;
    }
    
    // For other cases with no users, just log and return
    this.logger.warn(`No users found for ${approval.requestType} ${status} at Level ${levelNumber}. No email sent.`);
    return;
  }

  // Send emails to the found users
  await this.sendEmailsToUsers(approval, status, targetUsers, levelNumber);
}


private async sendEmailsToUsers(approval: Approval, status: string, users: { email: string }[], levelNumber: number) {
  this.logger.log(`Sending ${approval.requestType} ${status} emails to ${users.length} users at Level ${levelNumber}`);

  for (const user of users) {
    try {
      const template = this.getTemplateForApprovalType(approval.requestType, status);
      const subject = this.getEmailSubject(approval, status);
      const dynamicData = this.buildEmailDynamicData(approval, user.email);

      await this.mailService.sendMail({
        to: user.email,
        subject: subject,
        template: template,
        dynamicData: dynamicData,
      });

      this.logger.log(`✅ Sent ${approval.requestType} ${status} email to ${user.email} (Level ${levelNumber})`);
    } catch (error) {
      this.logger.error(`❌ Failed to send email to ${user.email}: ${error.message}`);
      // Continue with other users even if one fails
    }
  }
}

  private async sendToDefaultAdmin(approval: Approval, status?: string) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';

    const template = this.getTemplateForApprovalType(approval.requestType, status);
    const subject = `CONFIGURATION MISSING: ${this.getEmailSubject(approval, status)}`;
    const dynamicData = this.buildEmailDynamicData(approval, adminEmail);

    dynamicData.additionalNote = `No users configured for action: ${approval.requestType} with status: ${status}. Please update the email configuration.`;

    await this.mailService.sendMail({
      to: adminEmail,
      subject: subject,
      template: template,
      dynamicData: dynamicData,
    });
  }

  private async debugActionStructure(actionName: string) {
    try {
      this.logger.debug(`=== Debugging Action Structure for: ${actionName} ===`);

      const normalizedAction = this.normalizeActionForEmailConfig(actionName);
      this.logger.debug(`Normalized action for email config: ${normalizedAction}`);

      const emailConfig = await this.emailConfigService.findByAction(normalizedAction);
      this.logger.debug(`Email Config for ${normalizedAction}: ${JSON.stringify(emailConfig, null, 2)}`);

      if (!emailConfig) {
        this.logger.debug(`No email config found for normalized action: ${normalizedAction}`);
        const allConfigs = await this.emailConfigService.findAll();
        this.logger.debug(`Available actions in email config: ${allConfigs.map(c => c.action).join(', ')}`);
        return;
      }

      // Check Level 1 users
      const level1Users = await this.getUsersForApprovalLevel(actionName, 1);
      this.logger.debug(`Level 1 users found for ${actionName}: ${JSON.stringify(level1Users, null, 2)}`);

      // Check Level 2 users
      const level2Users = await this.getUsersForApprovalLevel(actionName, 2);
      this.logger.debug(`Level 2 users found for ${actionName}: ${JSON.stringify(level2Users, null, 2)}`);

      this.logger.debug(`=== End Debugging ===`);
    } catch (error) {
      this.logger.error(`Error debugging action structure: ${error.message}`);
    }
  }
}