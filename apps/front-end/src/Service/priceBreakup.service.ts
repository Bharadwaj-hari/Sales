import { api } from "./api.service";
import { PRICE_BREAKUP_API } from "../config/api.config";

export interface PriceBreakup {
  id?: string;
  salesOrderNumber: string;
  customerName: string;
  productModule: string;
  moduleInsurance: number;
  interestOnPaymentTerms: number;
  freight: number;
  hedgingCost: number;
  workingCapitalCost: number;
  spares: number;
  contingency: number;
  totalAllocatedCost: number;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePriceBreakupDto extends Omit<PriceBreakup, "id"> {}
export interface UpdatePriceBreakupDto extends Partial<PriceBreakup> {}

const PriceBreakupService = {
  async create(data: CreatePriceBreakupDto): Promise<PriceBreakup> {
    const res = await api.post(PRICE_BREAKUP_API.CREATE, data);
    return res;
  },

  async getAll(): Promise<PriceBreakup[]> {
    const res = await api.get(PRICE_BREAKUP_API.GET_ALL);
    console.log('res',res);
    return res;
  },

  async getOne(id: string): Promise<PriceBreakup> {
    const res = await api.get(PRICE_BREAKUP_API.GET_ONE(id));
    return res.data;
  },

  async update(id: string, data: UpdatePriceBreakupDto): Promise<PriceBreakup> {
    const res = await api.patch(PRICE_BREAKUP_API.UPDATE(id), data);
    return res;
  },

  async remove(id: string): Promise<void> {
    await api.delete(PRICE_BREAKUP_API.DELETE(id));
  },
};

export default PriceBreakupService;
