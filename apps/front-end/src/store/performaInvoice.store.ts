import { create } from "zustand";
import ProformaInvoiceService, { ProformaInvoice } from "../Service/performaInvoice.service";

interface ProformaInvoiceStore {
  invoice: ProformaInvoice | null;
  loading: boolean;
  fetchInvoiceById: (id: string) => Promise<void>;
  createInvoice: (payload: any) => Promise<ProformaInvoice | null>;
  setInvoice: (invoice: ProformaInvoice) => void;
}

export const useProformaInvoiceStore = create<ProformaInvoiceStore>((set) => ({
  invoice: null,
  loading: false,

  fetchInvoiceById: async (id: string) => {
    set({ loading: true });
    try {
      const invoice = await ProformaInvoiceService.getByUuid(id);
      set({ invoice, loading: false });
    } catch (err) {
      console.error("Failed to fetch invoice:", err);
      set({ loading: false });
    }
  },

  createInvoice: async (payload) => {
    set({ loading: true });
    try {
      const invoice = await ProformaInvoiceService.create(payload);
      set({ invoice, loading: false });
      return invoice;
    } catch (err) {
      console.error("Failed to create invoice:", err);
      set({ loading: false });
      return null;
    }
  },

  setInvoice: (invoice: ProformaInvoice) => set({ invoice }),
}));
