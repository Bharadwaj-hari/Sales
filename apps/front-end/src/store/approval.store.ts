// src/store/approvalStore.ts
import { create } from "zustand";
import { approvalService, Approval } from "../Service/approval.service";

interface ApprovalState {
  approvals: Approval[];
  selectedApproval: Approval | null;
  loading: boolean;
  fetchApprovals: () => Promise<void>;
  fetchApprovalById: (id: string) => Promise<void>;
  sendApprovalRequest: (payload: any) => Promise<void>;
}

export const useApprovalStore = create<ApprovalState>((set) => ({
  approvals: [],
  selectedApproval: null,
  loading: false,

  fetchApprovals: async () => {
    set({ loading: true });
    try {
      const data = await approvalService.getApprovals();
      console.log('approval data',data);
      set({ approvals: data });
    } catch (error) {
      console.error("Error fetching approvals:", error);
    } finally {
      set({ loading: false });
    }
  },

fetchApprovalById: async (id: number) => {
  set({ loading: true });
  try {
    const selected = await approvalService.getApprovalById(id); // keep as number
    console.log("Fetched approval:", selected); // Add logging here
    set({ selectedApproval: selected });
  } catch (error) {
    console.error("Error fetching approval:", error);
    set({ selectedApproval: null });
  } finally {
    set({ loading: false });
  }
},


    sendApprovalRequest: async (payload) => {
    set({ loading: true });
    try {
      await approvalService.sendApprovalRequest(payload);
    } catch (error) {
      console.error("Error sending approval request:", error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
}));
