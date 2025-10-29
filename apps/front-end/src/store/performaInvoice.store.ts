import { create } from "zustand";
import ProformaInvoiceService, { ProformaInvoice } from "../Service/performaInvoice.service";

interface ProformaInvoiceStore {
  invoice: ProformaInvoice | null;
  invoices: ProformaInvoice[]; // <-- add list
  loading: boolean;
  fetchInvoiceById: (id: string) => Promise<void>;
  fetchInvoicesBySplitOrder: (splitOrderId: string) => Promise<void>; // <-- new
  createInvoice: (payload: any) => Promise<ProformaInvoice | null>;
  setInvoice: (invoice: ProformaInvoice) => void;
  setInvoices: (invoices: ProformaInvoice[]) => void;
}

export const useProformaInvoiceStore = create<ProformaInvoiceStore>((set) => ({
  invoice: null,
  invoices: [],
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

  fetchInvoicesBySplitOrder: async (splitOrderId: string) => {
    set({ loading: true });
    try {
      const invoices = await ProformaInvoiceService.getAllBySplitOrder(splitOrderId);
      set({ invoices, loading: false });
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
      set({ invoices: [], loading: false });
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
  setInvoices: (invoices: ProformaInvoice[]) => set({ invoices }),
}));
