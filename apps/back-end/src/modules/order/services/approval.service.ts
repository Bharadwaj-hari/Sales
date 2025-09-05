import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Approval } from '../entity/approval.entity';
import { CreateApprovalDto } from '../dto/create-approval-dto';

export interface ApprovalResponse {
  id: number;
  orderId: string;
  orderAmount: string;
  customer: string;
  requestType: string;
  requestedBy: string;
  requestedDate: string;
  status: 'Approved' | 'Declined' | 'Pending';
}

@Injectable()
export class ApprovalService {
  constructor(
    @InjectRepository(Approval)
    private approvalRepo: Repository<Approval>,
  ) {}

  async createApproval(dto: CreateApprovalDto) {
    const approval = this.approvalRepo.create(dto as any);
    return this.approvalRepo.save(approval);
  }

  async getApprovalsForOrder(orderSplitId: string) {
    return this.approvalRepo.find({ where: { orderSplitId } });
  }

  async updateStatus(requestId: number, status: 'APPROVED' | 'REJECTED') {
    await this.approvalRepo.update({ requestId }, { status });
    return this.approvalRepo.findOne({ where: { requestId } });
  }

async getAllApprovals(): Promise<ApprovalResponse[]> {
  const approvals = await this.approvalRepo.find({
    relations: ['salesOrder', 'salesOrder.paymentDetails', 'requestedBy'], // include user
    order: { requestedDate: 'DESC' },
  });

  const statusMap: Record<string, 'Approved' | 'Declined' | 'Pending'> = {
    APPROVED: 'Approved',
    REJECTED: 'Declined',
    Pending: 'Pending',
  };

 return approvals.map((approval) => {
  const order = approval.salesOrder;

  const customerName =
    approval.customer ||
    order?.billTo ||
    order?.paymentDetails?.[0]?.extractedData?.customerName ||
    'Unknown';

  const orderId = (approval as any).orderId || '';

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
  };
});

}



}




/*
export interface Approval {
  id: string;
  orderId: string;
  orderAmount: string;
  customer: string;
  requestType: string;
  requestedBy: string;
  requestedDate: string;
  approver: string;
  status: 'Approved' | 'Declined' | 'Pending';
}

*@Injectable()
export class ApprovalsService {
  private approvals: Approval[] = [
    {
      id: '00017201',
      orderId: 'ORD-501',
      orderAmount: '¥4,25,000',
      customer: 'GreenTech Pvt',
      requestType: 'Payment',
      requestedBy: 'Rajesh Kumar',
      requestedDate: '18/07/2025',
      approver: 'Ananya Sharma',
      status: 'Approved'
    },
    {
      id: '00016510',
      orderId: 'ORD-502',
      orderAmount: '¥7,89,999',
      customer: 'SunRise Energy',
      requestType: 'Line Item Edit',
      requestedBy: 'Neha Verma',
      requestedDate: '15/07/2025',
      approver: 'Arjun Patel',
      status: 'Declined'
    },
    {
      id: '00016529',
      orderId: 'ORD-503',
      orderAmount: '¥2,95,500',
      customer: 'EcoVoit Ltd',
      requestType: 'Price Change',
      requestedBy: 'Prakash Nair',
      requestedDate: '05/05/2025',
      approver: 'Suresh Iyer',
      status: 'Pending'
    },
    {
      id: '00016525',
      orderId: 'ORD-504',
      orderAmount: '¥9,49,200',
      customer: 'EcoVoit Ltd',
      requestType: 'Payment',
      requestedBy: 'Manoj Das',
      requestedDate: '02/05/2025',
      approver: 'Rohan Mehta',
      status: 'Approved'
    },
    {
      id: '00016525',
      orderId: 'ORD-504',
      orderAmount: '¥3,10,700',
      customer: 'SunRise Energy',
      requestType: 'Price Change',
      requestedBy: 'Sneha Gupta',
      requestedDate: '10/04/2025',
      approver: 'Meera Pillai',
      status: 'Declined'
    },
    {
      id: '00016925',
      orderId: 'ORD-504',
      orderAmount: '¥5,75,800',
      customer: 'SunRise Energy',
      requestType: 'Line Item Edit',
      requestedBy: 'Kiran Joshi',
      requestedDate: '05/04/2025',
      approver: 'Rohit Sharma',
      status: 'Approved'
    },
    {
      id: '00016025',
      orderId: 'ORD-504',
      orderAmount: '¥2,95,500',
      customer: 'SunRise Energy',
      requestType: 'Price Change',
      requestedBy: 'Aditya Rao',
      requestedDate: '02/04/2025',
      approver: 'Anita Menon',
      status: 'Pending'
    }
    // ... add more here or later fetch from DB
  ];

  findAll(): Approval[] {
    return this.approvals;
  }
}
*/