// src/services/approvalService.ts
import axios from "axios";
import { api } from "../Service/api.service"
import { APPROVAL_API_ENDPOINTS } from "../config/api.config";


export interface Approval {
  id: number;
  orderId: string;
   orderSplitId: string;  
  orderAmount: string;
  customer: string;
  requestType: string;
  requestedBy: string;
  requestedDate: string;
  status: string;
  paymentRefNo: string;
  paymentDate :string;
  paymentMethod: string;
  lcNumber: string;
  lcAmount: string;
  bgNumber: string;
  bgAmount: string;
  validFrom: string;
  validTo: string;
  paymentDownloadUrl: string;
  comment?: string;
   details?: any;  
     salesOrder?: {
    id: string;
    salesPerson: string | null;
    soNumber?: string;
    requestedDeliveryDate?: string;
  };
}

export const approvalService = {
async getApprovals(page: number, limit: number): Promise<Approval[]> {
  const res = await api.post<{ success: boolean; data: Approval[] }>(
    APPROVAL_API_ENDPOINTS.GET_APPROVALS,
    { page, limit }
  );

  // safely log the response
  console.log("approval res", res);

  // check if data exists

  return res;
},


async getApprovalById(id: string): Promise<Approval | null> {
  try {
    const res = await api.get<Approval>(APPROVAL_API_ENDPOINTS.GET_APPROVAL_BY_ID(id));
    console.log('approval by Id res', res); // log the actual data
    return res ?? null; // use res.data directly
  } catch (error) {
    console.error('Error fetching approval by ID', error);
    return null;
  }
},

 async getApprovalsForOrder(orderSplitId: string): Promise<Approval[]> {
    const res = await api.get<{ success: boolean; data: Approval[] }>(
      `${APPROVAL_API_ENDPOINTS.GET_APPROVALS}?orderSplitId=${orderSplitId}`
    );
    return res;

  },

 async updateApprovalStatus(
  id: number,
  status: "APPROVED" | "REJECTED",
  lcData?: any,
  orderId?: number 
): Promise<Approval> {
  console.log("Sending updateApprovalStatus body:", { status, lcData, orderId });

  const res = await api.put<{ success: boolean; data: Approval }>(
    APPROVAL_API_ENDPOINTS.UPDATE_STATUS(id.toString()),
    { status, lcData, orderId }
  );

  return res?.data ?? res;
},





async sendApprovalRequest(payload: {
    orderSplitId: string;
    requestType: string;
    requestedBy: string;
    status: string;
    customer: string;
    orderAmount: string;
    orderId: string;
    details: any;
  }) {
    const res = await api.post(APPROVAL_API_ENDPOINTS.CREATE_APPROVAL, payload);
    return res?.data;
  },

 // approval.service.ts
async getPrices(): Promise<any> {
  try {
    const res = await api.get<{ success: boolean; data: any }>(
      APPROVAL_API_ENDPOINTS.GET_PRICES   // ✅ no () call
    );
    console.log("Prices response:", res);
    return res; // usually you'd want res.data not full axios response
  } catch (error) {
    console.error("Error fetching prices", error);
    throw error;
  }
},

async getLedgerBalance(soldToPartyId: string): Promise<any> {
  try {
    const res = await api.get<{ success: boolean; data: any }>(
      `${APPROVAL_API_ENDPOINTS.LEDGER_BALANCE}/${soldToPartyId}`
    );
    console.log("📡 Ledger balance response:", res);
    return res; // return the actual data
  } catch (error) {
    console.error("❌ Error fetching ledger balance", error);
    throw error;
  }
},

// src/services/approvalService.ts
async updateLineItemQuantity(
  soNumber: string,
  salesOrderItem: string,
  payload: { newQuantity: string; orderSplitId: string , approvalId?: number}
  
): Promise<any> {
  console.log('update payload',payload);
  const res = await api.put<{ success: boolean; data: any }>(
    `${APPROVAL_API_ENDPOINTS.UPDATE_LINE_ITEM(soNumber, salesOrderItem)}`,
    payload
  );
  return res;
}


};


