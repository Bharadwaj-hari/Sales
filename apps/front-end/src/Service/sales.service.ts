import { SALES_API } from "../config/api.config";
import { api } from "./api.service";

export interface SalesItem {
  orderNo: string;
  productName: string;
  quantity: number;
  customer: string;
  orderDate: string;
  expectedDeliveryDate: string;
  status: string;
  totalOrderValue: number;
}

export interface SalesResponse {
  items: SalesItem[];
  total: number;
  totalPages: number;
  currentPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface SalesQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'ASC' | 'DESC';
  search?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export async function getSalesData(params: SalesQueryParams) {
    const queryParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value.toString());
      }
    });

    const response = await api.get(`${SALES_API.GET_ORDERS}?${queryParams.toString()}`);
    console.log('sales service response',response);
    
    return response;
  }

export async function getOrderDetails(orderNo: string) {
    const response = await api.get(`${SALES_API.GET_ORDER_DETAILS}${orderNo}`);
    return response;
  }


  export const getAccountInformation=async(opertunityId: string) => {
    return await api.get(`${SALES_API.GET_ACCOUNT_INFORMATION}${opertunityId}`);
  };

  export const getPaymentTerms=async(search: string) => {
    return await api.get(`${SALES_API.GET_PAYMENT_TERMS}${search}`);
  };


  export const createDo=async(soNumber: string,data:any) => {
    return await api.post(`${SALES_API.CREATE_DO}${soNumber}`,{shipmentRoute:data});
  };

  export const getSoDetails = async (soNumber: string) => {
  const response = await api.get(`${SALES_API.GET_SO_DETAILS}${soNumber}`);
  console.log("SO Details response:", response);
  return response;
};
