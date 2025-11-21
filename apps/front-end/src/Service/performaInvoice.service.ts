import { api } from "./api.service"; // your axios wrapper
const PROFORMA_API_ENDPOINTS = {
  CREATE: "/proforma-invoice",
  GET_BY_UUID: (id: string) => `/proforma-invoice/uuid/${id}`,
    GET_BY_SPLIT_ORDER: (splitOrderId: string) => `/proforma-invoice/split-order/${splitOrderId}`,
     GET_BY_OPPORTUNITY: (opportunityId: string) => `/proforma-invoice/${opportunityId}`,
     SEND_MAIL: "/proforma-invoice/send-mail",
};

export interface ProformaInvoice {
  id: string;
  opportunityId: string;
  splitOrderId?: string | null;
  version: number;
  pdfPath: string;
  invoiceData: any;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProformaInvoiceDto {
  opportunityId: string;
  splitOrderId?: string | null;
  newApproval?: boolean;
  invoiceData?: any;
}

const ProformaInvoiceService = {
  async create(dto: CreateProformaInvoiceDto): Promise<ProformaInvoice> {
    const res = await api.post<ProformaInvoice>(PROFORMA_API_ENDPOINTS.CREATE, dto);
    return res;
  },

  async getByUuid(uuid: string): Promise<ProformaInvoice> {
    const res = await api.get<ProformaInvoice>(PROFORMA_API_ENDPOINTS.GET_BY_UUID(uuid));
    console.log('FE performa',res);
    return res;
  },

   async getAllBySplitOrder(splitOrderId: string): Promise<ProformaInvoice[]> {
    const res = await api.get<ProformaInvoice[]>(PROFORMA_API_ENDPOINTS.GET_BY_SPLIT_ORDER(splitOrderId));
    return res;
  },

  async sendMail(invoiceId: string) {
    const payload = { invoiceId };
    const res = await api.post(PROFORMA_API_ENDPOINTS.SEND_MAIL, payload);
    return res;
  },

  async downloadInvoice(invoiceId: string): Promise<Blob> {
  const url = `/proforma-invoice/${invoiceId}/download`;

  const res = await api.get(url, {
    responseType: "blob", // important
  });

  return res;
},

  async getAllByOpportunity(opportunityId: string): Promise<ProformaInvoice[]> {
    const res = await api.get<ProformaInvoice[]>(PROFORMA_API_ENDPOINTS.GET_BY_OPPORTUNITY(opportunityId));
    return res;
  }

};

export default ProformaInvoiceService;
