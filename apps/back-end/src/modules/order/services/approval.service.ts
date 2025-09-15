import { Injectable ,  NotFoundException,InternalServerErrorException,} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Approval } from '../entity/approval.entity';
import { CreateApprovalDto } from '../dto/create-approval-dto';
import { Document } from '../entity/document.entity';
import { updateSalesOrderLCStrictJSON } from '../../../util/extended/SalesOrder/api.lcBg';
import { addLineItemsSoNumber } from 'src/util/extended/SalesOrder/api.addLineItems';

export interface ApprovalResponse {
  id:number;
  orderId: string;
  customer: string;
  orderAmount: string;
  requestType: string;
  requestedBy: string;
  requestedDate: string;
  status: 'Approved' | 'Declined' | 'Pending';
  // Payment Information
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
   extractedData?:any;
   salesPerson?: string | null;
}

interface LCData {
  Lc_Number: string;
  Lc_Amount: string;
  Lc_currency: string;
  Lc_expiry: string;
}

@Injectable()
export class ApprovalService {
  constructor(
    @InjectRepository(Approval)
    private approvalRepo: Repository<Approval>,
  ) {}

async createApproval(dto: CreateApprovalDto) {
  const approval = this.approvalRepo.create({
    ...dto,
    requestedBy: dto.requestedBy
? ({ id: dto.requestedBy } as any) // 👈 convert string userId into UserEntity reference
      : undefined,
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


  return this.approvalRepo.save(approval);
}


  // approval.service.ts
async getApprovalsForOrder(orderSplitId: string) {
  const approvals = await this.approvalRepo.find({
    where: { orderSplitId },
    order: { requestedDate: 'DESC' },
    relations: ['requestedBy'],
  });

  console.log('approvals',approvals)
  return approvals.map((approval) => ({
    id: approval.displayCode,   // ✅ return displayCode instead of requestId
    orderId: approval.orderId,
    orderAmount: approval.orderAmount,
    customer: approval.customer,
    requestType: approval.requestType,
    requestedBy: approval.requestedBy?.email || '',
    requestedDate: approval.requestedDate,
    status: approval.status,
    details: approval.details,
    orderSplitId: approval.orderSplitId,
  }));
}

// approval.service.ts
async updateStatus(
  requestId: number,
  status: 'APPROVED' | 'REJECTED',
  lcDataFromClient?: Partial<LCData>, // Partial makes it optional from client
  orderId?: string
) {
  await this.approvalRepo.update({ requestId }, { status });
  const approval = await this.approvalRepo.findOne({ where: { requestId } });

  if (!approval) throw new NotFoundException(`Approval with requestId ${requestId} not found`);

  try {

    const salesOrder = (approval as any).salesOrderId;


    // Build lcData with defaults for all required fields
    const lcData: LCData = {
      Lc_Number: lcDataFromClient?.Lc_Number || (approval as any).lcNumber || '',
      Lc_Amount: lcDataFromClient?.Lc_Amount || (approval as any).lcAmount?.toString() || '0',
      Lc_currency: lcDataFromClient?.Lc_currency || (approval as any).lcCurrency || 'USD',
      Lc_expiry: lcDataFromClient?.Lc_expiry || (approval as any).lcExpiry || new Date().toISOString().split('T')[0],
    };

    console.log("Updating SAP SO:", orderId, "with LC Data:", lcData);


    if (status === 'APPROVED') {
      const sapResponse = await updateSalesOrderLCStrictJSON(orderId, lcData);
      console.log('SAP Update Response:', sapResponse);
    } else {
      console.log(`Skipping SAP update since status is ${status}`);
    }
  } catch (err) {
    console.error('Error sending update to SAP:', err);
    throw new InternalServerErrorException('Failed to update SAP Sales Order LC');
  }

  return approval;
}


async lineItemApprovals(dto:any){
     let data=await addLineItemsSoNumber('10001710');
     console.log(data);
     return data;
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
    order: { requestedDate: 'DESC' },
    skip: (page - 1) * limit,
    take: limit,
  });

  const statusMap: Record<string, 'Approved' | 'Declined' | 'Pending'> = {
    APPROVED: 'Approved',
    REJECTED: 'Declined',
    Pending: 'Pending',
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
    requestedBy: approval.requestedBy?.email || 'Unknown', // ✅ safe access
    requestedDate: approval.requestedDate
      ? new Date(approval.requestedDate).toLocaleDateString('en-GB')
      : '',
    status: statusMap[approval.status] ?? 'Pending',
     details: approval.details || {},
    paymentDownloadUrl: order?.documents?.[0]?.fileUrl || '',
    orderSplitId: approval.orderSplitId,
    salesPerson: order?.salesPerson || null,
  };
});

console.log('approvals',approvals);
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
  const paymentDoc = order?.documents?.[0]; 

  const statusMap: Record<string, 'Approved' | 'Declined' | 'Pending'> = {
    APPROVED: 'Approved',
    REJECTED: 'Declined',
    Pending: 'Pending',
  };

  return {
    id: approval.requestId,
    orderId: approval.orderId ,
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
    status: statusMap[approval.status] ?? 'Pending',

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
    details: approval.details || {},
     salesPerson: order?.salesPerson || null,
  };
}




}
