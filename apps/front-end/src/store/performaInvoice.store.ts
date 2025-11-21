import { create } from "zustand";
import ProformaInvoiceService, { ProformaInvoice } from "../Service/performaInvoice.service";

interface ProformaInvoiceStore {
  invoice: ProformaInvoice | null;
  invoices: ProformaInvoice[];
    invoicesByOpportunity: ProformaInvoice[]; 
  loading: boolean;
  fetchInvoiceById: (id: string) => Promise<void>;
  fetchInvoicesBySplitOrder: (splitOrderId: string) => Promise<void>; 
   fetchInvoicesByOpportunity: (opportunityId: string) => Promise<void>; 
  createInvoice: (payload: any) => Promise<ProformaInvoice | null>;
  sendInvoiceMail: (invoiceId: string) => Promise<any>;
  setInvoice: (invoice: ProformaInvoice) => void;
  setInvoices: (invoices: ProformaInvoice[]) => void;
   downloadInvoice: (invoiceId: string) => Promise<Blob>;
}

export const useProformaInvoiceStore = create<ProformaInvoiceStore>((set) => ({
  invoice: null,
  invoices: [],
   invoicesByOpportunity: [],
  loading: false,

    fetchInvoicesByOpportunity: async (opportunityId: string) => {
    set({ loading: true });
    try {
      const invoices = await ProformaInvoiceService.getAllByOpportunity(opportunityId);
      console.log('opportunity invoices',invoices);
      set({ invoicesByOpportunity: invoices, loading: false });
    } catch (err) {
      console.error("Failed to fetch invoices by opportunity:", err);
      set({ invoicesByOpportunity: [], loading: false });
    }
  },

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

  sendInvoiceMail: async (invoiceId: string) => {
  try {
    const result = await ProformaInvoiceService.sendMail(invoiceId);
    console.log("Mail sent successfully:", result);
    return result;
  } catch (error) {
    console.error("Failed to send invoice email:", error);
    throw error;
  }
},

downloadInvoice: async (invoiceId: string) => {
  try {
    const blob = await ProformaInvoiceService.downloadInvoice(invoiceId);
    return blob;
  } catch (error) {
    console.error("Download failed:", error);
    throw error;
  }
},



  setInvoice: (invoice: ProformaInvoice) => set({ invoice }),
  setInvoices: (invoices: ProformaInvoice[]) => set({ invoices }),
}));
