// src/services/approvalService.ts
import axios from "axios";
import { api } from "../Service/api.service"
import { SALES_API } from "../config/api.config";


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


export const approvalService = {
  async getApprovals(): Promise<Approval[]> {
  const res = await api.get<{ success: boolean; data: Approval[] }>(
    `${SALES_API.GET_ORDERS}/approvals`
  );

  // ✅ Add logs
  console.log("🔎 Approvals API raw response:", res);

  if (res.success) {
    console.log("✅ Approvals fetched:", res.data);
    return res.data;
  } else {
    console.warn("⚠️ Approvals fetch failed, returning empty array.");
    return [];
  }
},

  async getApprovalById(id: string): Promise<Approval | null> {
    const res = await api.get<{ success: boolean; data: Approval }>(
      `${SALES_API.GET_ORDERS}/approvals/${id}`
    );
    return res.success ? res.data : null;
  },
};


