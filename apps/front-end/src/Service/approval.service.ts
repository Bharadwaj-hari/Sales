// src/services/approvalService.ts
import axios from "axios";
import { api } from "../Service/api.service"
import { APPROVAL_API_ENDPOINTS } from "../config/api.config";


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
      APPROVAL_API_ENDPOINTS.GET_APPROVALS
    );
    console.log('approval res',res)
    return res ;
  },

  async getApprovalById(id: string): Promise<Approval | null> {
  const res = await api.get<{ success: boolean; data: Approval }>(
    APPROVAL_API_ENDPOINTS.GET_APPROVAL_BY_ID(id)
  );
  return res.success ? res.data : null;
},

};


