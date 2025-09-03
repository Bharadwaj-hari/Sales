import { SALES_API } from "../config/api.config";
import { api } from "./api.service";

// types/orderSplit.ts
export interface OrderSplitRequest {
  originalOrderId: number;
  shipFrom: string;
  shipTo: string;
  billTo: string;
  paymentTerm: string;
  materialCode: string;
  quantity: number;
  pricePerWp: number;
  comments?: string;
}

export interface OrderSplitResponse {
  id: number;
  subOrderId: string;
  originalOrderId: number;
  shipFrom: string;
  shipTo: string;
  billTo: string;
  paymentTerm: string;
  materialCode: string;
  quantity: number;
  pricePerWp: number;
  totalValue: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface OrderSplitSummary {
  totalOrderValue: number;
  totalOrderMW: number;
  currentOrderValue: number;
  currentOrderMW: number;
  pendingOrderValue: number;
  pendingOrderMW: number;
}


export async function orderSplitService(req: OrderSplitRequest) {
    const data=await api.post(`${SALES_API.SPLIT_ORDER}`, req);
    return data;
}