import { Injectable } from '@nestjs/common';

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


@Injectable()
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
