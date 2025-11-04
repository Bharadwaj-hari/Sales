import { toast } from "react-toastify";
import { orderSplitService } from "Service/order-split.service";
import {
  getOrderDetails,
  getSalesData,
  SalesQueryParams,
  SalesResponse,
   getDispatchOrdersBySplitOrderId
} from "../Service/sales.service";
import LZString from "lz-string";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface DispatchOrder {
  id: string;
  dispatchOrderNo: string;
  quantity: number;
  details: any[];
  createdAt: string;
  orderSplit: any;
}

interface SalesState {
  data: SalesResponse | null;
  loading: boolean;
  error: string | null;
  filters: SalesQueryParams;
  statusOptions: string[];
  orderSelected: any | null;

  dispatchOrders: DispatchOrder[];
  loadingDispatchOrders: boolean;

  fetchDispatchOrders: (splitOrderId: string | number) => Promise<void>;
  clearDispatchOrders: () => void;

  // Actions
  fetchSalesData: (params?: Partial<SalesQueryParams>) => Promise<void>;
  fetchStatusOptions: () => Promise<void>;
  updateFilters: (filters: Partial<SalesQueryParams>) => void;
  resetFilters: () => void;
  getDataPerOrder: (orderId: string) => Promise<void>;
  splitOrder: (order: any) => Promise<any>;
}

const initialFilters: SalesQueryParams = {
  page: 1,
  limit: 10,
  sortBy: "orderDate",
  order: "DESC",
  search: "",
  startDate: "",
  endDate: "",
  status: "",
};

export const useSalesStore = create<SalesState>()(
  persist(
    (set, get) => ({
      data: null,
      loading: false,
      error: null,
      filters: initialFilters,
      statusOptions: [],
      orderSelected: null,
       dispatchOrders: [],
  loadingDispatchOrders: false,

      fetchSalesData: async (params = {}) => {
        try {
          set({ loading: true, error: null });

          const currentFilters = get().filters;
          const mergedFilters = { ...currentFilters, ...params };

          // Update filters with new values
          set({ filters: mergedFilters });

          const response = await getSalesData(mergedFilters);
          console.log('sales response',response);
          set({ data: response.data, loading: false });
        } catch (error: any) {
          set({
            error:
              error instanceof Error
                ? error.message
                : "Failed to fetch sales data",
            loading: false,
          });
        }
      },

  fetchDispatchOrders: async (splitOrderId: string | number) => {
        set({ loadingDispatchOrders: true });
        try {
          const dispatchOrders = await getDispatchOrdersBySplitOrderId(splitOrderId);
          set({ dispatchOrders });
        } catch (error) {
          console.error('Error fetching dispatch orders:', error);
          toast.error('Failed to fetch dispatch orders');
          // Optionally set empty array on error
          set({ dispatchOrders: [] });
        } finally {
          set({ loadingDispatchOrders: false });
        }
      },
    clearDispatchOrders: () => {
    set({ dispatchOrders: [] });
  },
      fetchStatusOptions: async () => {
        try {
          const options = ["Success", "Failed", "Pending"];
          set({ statusOptions: options });
        } catch (error) {
          console.error("Failed to fetch status options:", error);
        }
      },

      updateFilters: (newFilters) => {
  const currentFilters = get().filters;

  // Reset to page 1 only if a filter (not page) is changed
  const filterKeys = ['search', 'status', 'startDate', 'endDate', 'sortBy', 'order'];
  const shouldResetPage = Object.keys(newFilters).some(key => filterKeys.includes(key));

  const updatedFilters = {
    ...currentFilters,
    ...newFilters,
    page: shouldResetPage ? 1 : newFilters.page ?? currentFilters.page
  };

  set({ filters: updatedFilters });
  get().fetchSalesData(updatedFilters);
},


      getDataPerOrder: async (orderId: string) => {
        try {
          let orderSelected = await getOrderDetails(orderId);
          set({ orderSelected: orderSelected.data });
        } catch (error: any) {
          console.log(error);
          toast.error(error.message);
        }
      },

      resetFilters: () => {
        set({ filters: initialFilters });
        get().fetchSalesData(initialFilters);
      },

      splitOrder: async (order: any) => {
        try {
          let d = await orderSplitService({ ...order });
          return d;
        } catch (error: any) {
          toast.error(error.message);
        }
      },
    }),
    {
      name: "sales-store", // storage key
     storage: {
        getItem: (name) => {
          const value = sessionStorage.getItem(name);
          if (!value) return null;
          try {
            return JSON.parse(LZString.decompress(value) || "{}");
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          const compressed = LZString.compress(JSON.stringify(value));
          sessionStorage.setItem(name, compressed);
        },
        removeItem: (name) => sessionStorage.removeItem(name),
      },
      partialize: (state) => ({
        filters: state.filters,
       // data:state.data,
        orderSelected: state.orderSelected,
        //  currentOrderId: state.orderSelected?.opportunity?.opportunity_id || null,
      }), // only persist what you want
    }
  )
);
