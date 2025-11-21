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
import { updateSoDetailsR2R3 } from 'src/util/extended/SalesOrder/api.updateSO';
import { editShipToParty, IncotermsClassification } from 'src/util/extended/SalesOrder/api.editHedder';
import { CreateUserDto } from 'src/util/extended/Customer_creation/createUser';
import { CustomersService } from 'src/modules/customer/customers.service';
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
        ? ({ id: dto.requestedBy } as any)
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
  status: 'APPROVED' | 'REJECTED' | 'PARTIAL_APPROVED',
  payloadFromClient?: any,
  orderId?: string
) {
  const approval = await this.approvalRepo.findOne({ where: { requestId } });
  if (!approval) throw new NotFoundException(`Approval with requestId ${requestId} not found`);

  // -------------------------------------------------------------
  // 1️⃣ STATUS NORMALIZATION (Partial vs Full Approvals)
  // -------------------------------------------------------------
  if (status === 'APPROVED') {
    const normalizedType = approval.requestType.replace(/\s+/g, '_').toUpperCase();

    if (['PAYMENT', 'EXCEPTION'].includes(normalizedType)) {
      // First approval = Partial
      if (approval.status === 'Pending') status = 'PARTIAL_APPROVED';
      // Second approval = Full
      else if (approval.status === 'PARTIAL_APPROVED') status = 'APPROVED';
    } else {
      status = 'APPROVED';
    }
  }

  // Save status
  approval.status = status;
  await this.approvalRepo.save(approval);

  // Sync status back to Quote
  await this.salesService.syncApprovalStatusToQuote(requestId);

  // Normalize requestType
  const requestType = approval.requestType.replace(/\s+/g, '_').toUpperCase();

  // Trigger PI update for LINE_ITEM & PRICE_CHANGE (only on full approval)
  if (status === 'APPROVED' && ['LINE_ITEM', 'PRICE_CHANGE'].includes(requestType)) {
    await this.triggerProformaInvoiceUpdate(approval, requestType);
  }

  // Handle customer create rejection – update metadata
  if (requestType === 'CUSTOMER_CREATE') {
    const customer = await this.customerService.findOne(approval.details.id);

    if (payloadFromClient?.comments) {
      await this.customerService.save({
        ...customer,
        metadata: { ...customer.metadata, comment: payloadFromClient.comments },
        status: 'declined',
      });
    }
  }

  // -------------------------------------------------------------
  // 2️⃣ REQUEST TYPE HANDLERS
  // -------------------------------------------------------------
  const handlers: Record<string, () => Promise<void>> = {
    PAYMENT: async () => {
      const extracted = approval.details?.extractedData || {};

      const lcData: LCData = {
        Lc_Number: payloadFromClient?.Lc_Number || extracted.lcNumber || '',
        Lc_Amount: payloadFromClient?.Lc_Amount || extracted.lcAmount?.toString() || '0',
        Lc_currency: 'INR',
        Lc_expiry: '20250930',
      };

      updateSoDetailsR2R3(orderId, status === 'PARTIAL_APPROVED' ? 'X' : ' ');

      await updateSalesOrderLCStrictJSON(orderId, lcData);
      await this.sendEmailForAction(approval);
    },

    LINE_ITEM: async () => {
      const products = approval.details.changedProducts || [];

      let pricingData: any[] = [];
      try {
        const apiRes = await fetch(API_ROUTES.GET_MATERIAL_PRICE_INFO.GET_PRICE);
        const result = await apiRes.json();
        pricingData = Array.isArray(result) ? result : result.data || [];
      } catch {
        pricingData = dummy.data;
      }

      // Add new line items
      const newProducts = products.filter((p) => p.isNew);

      for (const product of newProducts) {
        await addLineItemsSoNumber({
          soNumber: approval.orderId,
          salesOrderItem: product.salesOrderItem,
          material: product.materialCode,
          requestedQuantity: product.newQuantity,
          shipFrom: product.shipFrom || '1015',
          pricingElements: [
            { ConditionType: 'ZEWP', ConditionRateValue: String(product.originalWp), ConditionQuantity: '1', ConditionQuantityUnit: 'W' },
            { ConditionType: 'ZMDR', ConditionRateValue: String(product.pricePerWp), ConditionQuantity: '1', ConditionQuantityUnit: 'W' },
          ],
          originalWp: product.originalWp,
          pricePerWp: product.pricePerWp,
        });

        product.isNew = false;
      }

      // Persist changes
      approval.details.changedProducts = products;
      await this.approvalRepo.save(approval);

      // Generate PI only after full approval
      if (status === 'APPROVED') {
        const approvalWithRelations = await this.approvalRepo.findOne({
          where: { requestId },
          relations: ['salesOrder'],
        });

        if (approvalWithRelations?.salesOrder) {
          // await this.proformaInvoiceService.generateNewVersion(
          //   approvalWithRelations.salesOrder.id.toString(),
          //   'LINE_ITEM'
          // );
        }
      }
    },

    PRICE_CHANGE: async () => {
      const products = approval.details.changedProducts || [];

      for (const product of products) {
        const elements = await fetchPricingElements({
          soNumber: approval.orderId,
          salesOrderItem: product.salesOrderItem,
        });

        const target = elements.find((e) => e.type === 'ZMDR');
        if (!target) continue;

        await updatePriceElement({
          soNumber: approval.orderId,
          salesOrderItem: product.salesOrderItem,
          step: target.step!,
          counter: target.counter!,
          newRate: String(product.pricePerWp),
          newQuantity: '1',
        });
      }

      approval.details.changedProducts = products;
      await this.approvalRepo.save(approval);

      if (status === 'APPROVED') {
        const approvalWithRelations = await this.approvalRepo.findOne({
          where: { requestId },
          relations: ['salesOrder'],
        });

        if (approvalWithRelations?.salesOrder) {
          // await this.proformaInvoiceService.generateNewVersion(
          //   approvalWithRelations.salesOrder.id.toString(),
          //   'PRICE_CHANGE'
          // );
        }
      }
    },

    EXCEPTION: async () => {
      updateSoDetailsR2R3(orderId, status === 'PARTIAL_APPROVED' ? 'X' : ' ');

      // Trigger EXCEPTION level-2 approval automatically
      if (status === 'PARTIAL_APPROVED') {
        const existingSecondApproval = await this.approvalRepo.findOne({
          where: {
            orderSplitId: approval.orderSplitId,
            requestType: 'EXCEPTION',
            status: 'PENDING',
          },
        });

        if (!existingSecondApproval) {
          const secondApproval = this.approvalRepo.create({
            orderId: approval.orderId,
            orderSplitId: approval.orderSplitId,
            requestType: 'EXCEPTION',
            status: 'PENDING',
            requestedBy: approval.requestedBy,
            requestedDate: new Date(),
            details: approval.details,
          });

          await this.approvalRepo.save(secondApproval);
          await this.sendEmailForAction(secondApproval);
        }
      }
    },

    DELIVERY_EDIT: async () => {
      if (payloadFromClient?.incoterm) {
        await IncotermsClassification({
          IncotermsClassification: payloadFromClient.incoterm,
          SalesOrder: approval.orderId,
        });
      }

      if (payloadFromClient?.shipTo) {
        await editShipToParty({
          Customer: payloadFromClient.shipTo,
          SalesOrder: approval.orderId,
        });
      }

      await this.approvalRepo.update({ requestId }, { status: 'APPROVED' });
    },

    CUSTOMER_CREATE: async () => {
      if (status === 'REJECTED') return;

      const data = await CreateUserDto(approval.details);

      await this.approvalRepo.save({
        ...approval,
        id: approval.requestId,
        details: { ...approval.details, ...data },
        status: 'APPROVED',
      });

      const customer = await this.customerService.findOne(approval.details.id);
      await this.customerService.save({
        ...customer,
        metadata: { ...customer.metadata, ...data },
        status: 'approved',
      });
    },
  };

  // -------------------------------------------------------------
  // Execute handler
  // -------------------------------------------------------------
  try {
    if (status === 'APPROVED' || ['EXCEPTION', 'CUSTOMER_CREATE'].includes(requestType)) {
      if (handlers[requestType]) {
        await handlers[requestType]();
      }
    }
  } catch (err) {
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
      paymentDownloadUrl: paymentDoc?.fileUrl || '',
      salesPerson: order?.salesPerson || null,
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

private async sendEmailForAction(approval: Approval) {
  if (!approval.requestType) return;

  const actions = await this.actionsSercice.getActions();
  this.logger.log(`Available actions: ${JSON.stringify(actions, null, 2)}`);
  this.logger.log(`Looking for action for requestType: ${approval.requestType}, status: ${approval.status}`);

  let actionToUse: any;

  // Normalize the requestType to match action IDs
  const normalizedType = approval.requestType
    .toLowerCase()
    .replace(/\s+/g, ' ') // Keep spaces for matching
    .trim();

  this.logger.log(`Normalized type: "${normalizedType}"`);

  // Find the action by ID (case-insensitive)
  actionToUse = actions.find(a => 
    a.id.toLowerCase() === normalizedType.toLowerCase()
  );

  if (!actionToUse) {
    this.logger.warn(`No action found for requestType: ${approval.requestType}`);
    return;
  }

  this.logger.log(`Found action: ${actionToUse.name}, Levels: ${actionToUse.levels?.length}`);

  // Normalize status for comparison (case-insensitive)
  const normalizedStatus = approval.status.toUpperCase();
  this.logger.log(`Normalized status: ${normalizedStatus}`);

  // Determine which level to use based on status
  let targetLevel: any;

  if (normalizedStatus === 'PENDING') {
    // For initial pending status, use Level 1
    targetLevel = actionToUse.levels?.find(level => 
      level.name.toLowerCase().includes('level 1') || 
      level.name.toLowerCase().includes('1')
    );
    this.logger.log(`Looking for Level 1 for PENDING status`);
  } else if (normalizedStatus === 'PARTIAL_APPROVED') {
    // For partial approval, use Level 2
    targetLevel = actionToUse.levels?.find(level => 
      level.name.toLowerCase().includes('level 2') || 
      level.name.toLowerCase().includes('2')
    );
    this.logger.log(`Looking for Level 2 for PARTIAL_APPROVED status`);
  }

  // If no level found by name pattern, fallback to first level for PENDING
  if (!targetLevel && normalizedStatus === 'PENDING') {
    targetLevel = actionToUse.levels?.[0];
    this.logger.log(`Falling back to first level: ${targetLevel?.name}`);
  }

  if (!targetLevel) {
    this.logger.warn(`No target level found for status: ${approval.status} (normalized: ${normalizedStatus})`);
    this.logger.log(`Available levels: ${JSON.stringify(actionToUse.levels?.map(l => l.name))}`);
    return;
  }

  this.logger.log(`Using level: ${targetLevel.name}, Users: ${targetLevel.users?.length || 0}`);

  if (!targetLevel.users?.length) {
    this.logger.warn(`No users assigned to level: ${targetLevel.name}`);
    return;
  }

  const emails = targetLevel.users.map(u => u.email);
  const subject = `Approval Notification: ${approval.requestType}`;
  const body = `
Hello,

A new ${approval.requestType} approval has been created.
Order ID: ${approval.orderId}
Amount: ${approval.orderAmount}
Status: ${approval.status}

You can view the details in the portal.
`;

  this.logger.log(`Sending emails to: ${emails.join(', ')}`);

  for (const email of emails) {
    try {
      await this.mailService.sendMail({ 
        to: email, 
        subject, 
        text: body 
      });
      this.logger.log(`✅ Email sent successfully to: ${email}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send email to ${email}:`, error);
    }
  }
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

    console.log('changedProducts', changedProducts);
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
          totalAmount: changedProduct.totalValue,
          // Preserve other important fields
          materialDescription: changedProduct.description || existingProduct.materialDescription,
          material: changedProduct.materialCode || existingProduct.material,
          hsnCode: existingProduct.hsnCode || '85414300',
          unit: existingProduct.unit || 'Nos'
        };

        this.logger.log(`✅ Updated existing product: ${changedProduct}`);
      } else if (changedProduct.isNew) {
        // ✅ Add new product with complete structure
        const newProduct = {
          materialCode: changedProduct.materialCode,
          material: changedProduct.materialCode,
          materialDescription: changedProduct.materialDescription,
          hsnCode: '85414300',
          pricePerModule: changedProduct.pricePerWp || 0,
          pricePerUnit: changedProduct.pricePerWp || 0,
          pricePerWp: changedProduct.pricePerWp,
          quantity: changedProduct.newQuantity || changedProduct.quantity || 0,
          newQuantity: changedProduct.newQuantity,
          unit: 'Nos',
          totalValue: changedProduct.totalValue,
          value: changedProduct.totalValue, // Also set value to match totalValue
          totalAmount: changedProduct.totalValue,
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
          (p.materialDescription && changedProduct.materialDescription &&
            p.materialDescription.includes(changedProduct.materialDescription))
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
          // CRITICAL FIX: Preserve totalValue if provided in changedProduct
          totalValue: changedProduct.totalValue,
          value: changedProduct.totalValue,
          totalAmount: changedProduct.totalValue,
        };

        this.logger.log(`✅ Updated pricing for: ${changedProduct.materialCode}, New Price: ${newPrice}, totalValue: ${updatedProducts[existingIndex].totalValue}`);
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

      // Log current totalValues before update
      if (updatedData.invoiceData?.items) {
        updatedData.invoiceData.items.forEach((item: any, index: number) => {
          this.logger.debug(`📋 Before update - Item ${index}: ${item.materialCode}, salesOrderItem: ${item.salesOrderItem}, totalValue: ${item.totalValue}`);
        });
      }

      switch (requestType) {
        case 'LINE_ITEM':
          if (approval.details?.changedProducts) {
            this.logger.log(`📦 Processing ${approval.details.changedProducts.length} LINE_ITEM changes`);

            // Log changed products totalValues
            approval.details.changedProducts.forEach((changed: any, index: number) => {
              this.logger.debug(`🔄 Changed product ${index}: ${changed.materialCode}, salesOrderItem: ${changed.salesOrderItem}, totalValue: ${changed.totalValue}`);
            });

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

            // Log changed products totalValues
            approval.details.changedProducts.forEach((changed: any, index: number) => {
              this.logger.debug(`💰 Changed product ${index}: ${changed.materialCode}, salesOrderItem: ${changed.salesOrderItem}, totalValue: ${changed.totalValue}`);
            });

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

      // Log updated totalValues after update
      if (updatedData.invoiceData?.items) {
        updatedData.invoiceData.items.forEach((item: any, index: number) => {
          this.logger.debug(`✅ After update - Item ${index}: ${item.materialCode}, salesOrderItem: ${item.salesOrderItem}, totalValue: ${item.totalValue}`);
        });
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

    // Use totalValue from payload if available, otherwise calculate
    const subtotal = productDetails.reduce((sum: number, product: any) => {
      const productTotal = product.totalValue !== undefined ? product.totalValue :
        (product.totalAmount || product.value || 0);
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
