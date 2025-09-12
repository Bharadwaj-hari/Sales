// src/store/approvalStore.ts
import { create } from "zustand";
import { approvalService, Approval } from "../Service/approval.service";
import { toast } from "react-toastify";

interface ApprovalState {
  approvals: Approval[];
  selectedApproval: Approval | null;
  loading: boolean;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  fetchApprovals: (page: number, limit: number) => Promise<void>;
  fetchApprovalById: (id: string) => Promise<void>;
  updateStatus: (id: number, status: "APPROVED" | "REJECTED") => Promise<void>;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

export const useApprovalStore = create<ApprovalState>((set,get) => ({
  approvals: [],
  selectedApproval: null,
  loading: false,
  totalCount: 0,
  currentPage: 1,
  pageSize: 10,

  fetchApprovals: async (page: number, limit: number) => {
    set({ loading: true });
    try {
      const response = await approvalService.getApprovals(page, limit);
      
      // Handle different response structures
      if (Array.isArray(response)) {
        // If response is just an array (no pagination info)
        set({ 
          approvals: response,
          totalCount: response.length,
          currentPage: page
        });
      } else if (response && typeof response === 'object') {
        // If response has pagination structure { approvals: [], count: number }
        set({ 
          approvals: response.approvals || response.data || [],
          totalCount: response.count || response.total || 0,
          currentPage: page
        });
      } else {
        set({ approvals: [], totalCount: 0, currentPage: page });
      }
    } catch (error) {
      console.error("Error fetching approvals:", error);
    } finally {
      set({ loading: false });
    }
  },

   updateStatus: async (id: number, status: "APPROVED" | "REJECTED", lcData?: any) => {
    set({ loading: true });
    try {
      const updated = await approvalService.updateApprovalStatus(id, status,lcData);
      console.log('updated',updated)

      // update in approvals list
      const { approvals } = get();
      const updatedApprovals = approvals.map((a) =>
        a.id === id ? { ...a, status: updated.status } : a
      );

      set({
        approvals: updatedApprovals,
        selectedApproval: updated,
        loading: false,
      });

      // ✅ show toast
      toast.success(`Approval status updated to ${status}`);
    } catch (err) {
      console.error("Failed to update status:", err);
      toast.error("Failed to update approval status");
      set({ loading: false });
    }
  },


  fetchApprovalById: async (id: number) => {
    set({ loading: true });
    try {
      const selected = await approvalService.getApprovalById(id);
      console.log("Fetched approval:", selected);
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

  setPage: (page: number) => set({ currentPage: page }),
  setPageSize: (size: number) => set({ pageSize: size }),
}));