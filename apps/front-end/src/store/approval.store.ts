// src/store/approvalStore.ts
import { create } from "zustand";
import { approvalService, Approval } from "../Service/approval.service";
import { toast } from "react-toastify";

interface ApprovalState {
  approvals: Approval[];
  selectedApproval: Approval | null;
  prices: any[]; 
  loading: boolean;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  fetchApprovals: (page: number, limit: number) => Promise<void>;
  fetchApprovalById: (id: string) => Promise<void>;
  fetchPrices: (orderId: string) => Promise<void>;  
  updateStatus: (id: number, status: "APPROVED" | "REJECTED",extraPayload?:any, orderId?:any) => Promise<void>;
  updateLineItem: (soNumber: string, salesOrderItem: string, newQuantity: number, orderSplitId: string, materialCode?: string, reason?: string,approvalId?:number) => Promise<any>;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

export const useApprovalStore = create<ApprovalState>((set,get) => ({
  approvals: [],
  selectedApproval: null,
  prices: [],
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

  updateStatus: async (id, status, extraPayload?, orderId?) => {
  set({ loading: true });

  try {
    const { selectedApproval } = get();

    if (!selectedApproval) throw new Error("No selected approval found");

    // Determine the payload based on requestType
    let payloadToSend: any = undefined;

    switch (selectedApproval.requestType) {
      case "PAYMENT":
        payloadToSend = {
          Lc_Number: extraPayload?.Lc_Number || selectedApproval.lcNumber || '',
          Lc_Amount: extraPayload?.Lc_Amount || selectedApproval.lcAmount?.toString() || '0',
          Lc_currency: extraPayload?.Lc_currency || selectedApproval.lcCurrency || 'INR',
          Lc_expiry: extraPayload?.Lc_expiry || selectedApproval.lcExpiry || new Date().toISOString().split('T')[0],
        };
        break;

      case "LINE_ITEM":
        payloadToSend = {
          soNumber: extraPayload?.soNumber || selectedApproval.orderId,
            salesOrderItem: extraPayload?.SalesOrderItem,
          material: extraPayload?.materialCode || selectedApproval?.details?.subOrder?.products?.[0]?.code,
          requestedQuantity: extraPayload?.newQuantity || selectedApproval?.details?.subOrder?.products?.[0]?.quantity,
          shipFrom: extraPayload?.shipFrom || selectedApproval?.details?.delivery?.shipFrom || '1001',
        };
        break;

      case "PRICE_CHANGE":
        payloadToSend = {
          soNumber: extraPayload?.soNumber || selectedApproval.orderId,
          productCode: extraPayload?.productCode || selectedApproval?.details?.subOrder?.products?.[0]?.code,
          newPrice: extraPayload?.newPrice || selectedApproval?.details?.subOrder?.products?.[0]?.pricePerWp,
        };
        break;

      case "MAIN_ORDER":
         payloadToSend = {
          incoterm: extraPayload?.incoterm,
          shipTo: extraPayload?.shipTo,
          shipFrom: extraPayload?.shipFrom,
          paymentTerm: extraPayload?.paymentTerm,
          billedTo: extraPayload?.billedTo,
          totalOrder: extraPayload?.totalOrder,
          materialCode: extraPayload?.materialCode,
          materialDescription: extraPayload?.materialDescription,
          wattPeak: extraPayload?.wattPeak,
          pricePerWP: extraPayload?.pricePerWP,
          lineItemTotalValue: extraPayload?.lineItemTotalValue,
          oldQuantity: extraPayload?.oldQuantity,
          newQuantity: extraPayload?.newQuantity,
          masterOrderQuantity: extraPayload?.masterOrderQuantity,
          customer: extraPayload?.customer,
          orderDate: extraPayload?.orderDate,
          totalValue: extraPayload?.totalValue,
          masterTotalValue: extraPayload?.masterTotalValue,
          crdd: extraPayload?.crdd,
          salesPerson: extraPayload?.salesPerson,
          opportunityId: extraPayload?.opportunityId,
          orderId: extraPayload?.orderId,
          orderSplitId: extraPayload?.orderSplitId
        };
        break;

      default:
        payloadToSend = extraPayload; // fallback
    }

    // Send request to backend
    const updated = await approvalService.updateApprovalStatus(
      id,
      status,
      payloadToSend,
      orderId || selectedApproval.orderId
    );

    // Update the store locally
    const { approvals } = get();
    const updatedApprovals = approvals.map((a) =>
      a.id === id ? { ...a, status: updated.status } : a
    );

    set({
      approvals: updatedApprovals,
      selectedApproval: updated,
      loading: false,
    });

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

  fetchPrices: async () => {
  set({ loading: true });
  try {
    const prices = await approvalService.getPrices(); // 👈 no orderId
    console.log("Fetched prices:", prices);
    set({ prices }); // store only the prices array
  } catch (error) {
    console.error("Error fetching prices:", error);
    toast.error("Failed to fetch prices");
  } finally {
    set({ loading: false });
  }
},

// src/store/approvalStore.ts (enhanced updateLineItem function)
updateLineItem: async (
  soNumber: string,
  salesOrderItem: string,
  newQuantity: number,
  orderSplitId: string,
  materialCode?: string,
  reason?: string,
  approvalId?:number
) => {
  set({ loading: true });
  try {
    const res = await approvalService.updateLineItemQuantity(
      soNumber,
      salesOrderItem,
      
       {
    newQuantity: newQuantity.toString(), // SAP expects a string
    orderSplitId,
    approvalId,
  }
    
    );
    

    // after SAP update, also send approval request
    const { selectedApproval } = get();
    const approvalPayload = {
      orderSplitId,
      requestType: "LINE_ITEM",
      requestedBy: selectedApproval?.requestedBy || "system",
      status: "PENDING",
      customer: selectedApproval?.customer || "",
      orderAmount: selectedApproval?.orderAmount || "",
      orderId: soNumber,
      details: {
        salesOrderItem,
        newQuantity,
        materialCode,
        reason: reason || "Quantity update",
        changedProducts: [
          {
            materialCode,
            salesOrderItem,
            oldQuantity: selectedApproval?.details?.changedProducts?.[0]?.oldQuantity || newQuantity,
            newQuantity,
            reason: reason || "Quantity update"
          }
        ]
      },
    };
    console.log('update approvalPayload',approvalPayload);
    
    await approvalService.sendApprovalRequest(approvalPayload);
    toast.success("Line item updated and approval created");
    return res;
  } catch (err) {
    console.error("❌ Failed to update line item:", err);
    toast.error("Failed to update line item");
    throw err;
  } finally {
    set({ loading: false });
  }
},

  setPage: (page: number) => set({ currentPage: page }),
  setPageSize: (size: number) => set({ pageSize: size }),
}));