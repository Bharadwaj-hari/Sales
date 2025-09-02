// src/store/approvalStore.ts
import { create } from "zustand";
import { approvalService, Approval } from "../Service/approval.service";

interface ApprovalState {
  approvals: Approval[];
  selectedApproval: Approval | null;
  loading: boolean;
  fetchApprovals: () => Promise<void>;
  fetchApprovalById: (id: string) => Promise<void>;
}

export const useApprovalStore = create<ApprovalState>((set) => ({
  approvals: [],
  selectedApproval: null,
  loading: false,

  fetchApprovals: async () => {
    set({ loading: true });
    try {
      const data = await approvalService.getApprovals();
      set({ approvals: data });
    } catch (error) {
      console.error("Error fetching approvals:", error);
    } finally {
      set({ loading: false });
    }
  },

  fetchApprovalById: async (id: string) => {
    set({ loading: true });
    try {
      const approval = await approvalService.getApprovalById(id);
      set({ selectedApproval: approval });
    } catch (error) {
      console.error("Error fetching approval details:", error);
    } finally {
      set({ loading: false });
    }
  },
}));
