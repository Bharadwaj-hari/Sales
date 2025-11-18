// src/store/pdi.store.ts
import { create } from 'zustand';
import { pdiService, PDIStatus } from '../Service/pdi.service';
import { toast } from 'react-toastify';

interface PDIState {
  pdiStatus: PDIStatus | null;
  loading: boolean;
  requesting: boolean;
  canRequest: boolean | null;
  
  requestPDI: (orderSplitId: string, requestedBy: string) => Promise<boolean>;
  getPDIStatus: (orderSplitId: string) => Promise<void>;
  checkCanRequest: (orderSplitId: string) => Promise<void>;
  clearStatus: () => void;
  reset: () => void;
}

export const usePDIStore = create<PDIState>((set, get) => ({
  pdiStatus: null,
  loading: false,
  requesting: false,
  canRequest: null,

  requestPDI: async (orderSplitId: string, requestedBy: string): Promise<boolean> => {
    set({ requesting: true });
    try {
      const response = await pdiService.requestPDI(orderSplitId, requestedBy);
      
      if (response.success) {
        toast.success('PDI request submitted successfully');
        await get().getPDIStatus(orderSplitId);
        await get().checkCanRequest(orderSplitId);
        return true;
      } else {
        throw new Error(response.message);
      }
    } catch (error: any) {
      console.error('Error requesting PDI:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to request PDI';
      toast.error(errorMessage);
      return false;
    } finally {
      set({ requesting: false });
    }
  },

  getPDIStatus: async (orderSplitId: string) => {
    set({ loading: true });
    try {
      const status = await pdiService.getPDIStatus(orderSplitId);
      set({ pdiStatus: status });
    } catch (error: any) {
      console.error('Error fetching PDI status:', error);
    } finally {
      set({ loading: false });
    }
  },

  checkCanRequest: async (orderSplitId: string) => {
    try {
      const canRequest = await pdiService.canRequestPDI(orderSplitId);
      set({ canRequest });
    } catch (error: any) {
      console.error('Error checking if PDI can be requested:', error);
      set({ canRequest: false });
    }
  },

  clearStatus: () => set({ pdiStatus: null }),
  
  reset: () => set({ 
    pdiStatus: null, 
    canRequest: null,
    loading: false,
    requesting: false 
  })
}));