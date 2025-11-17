import { create } from "zustand";
import PriceBreakupService, { PriceBreakup } from "../Service/priceBreakup.service";

interface PriceBreakupState {
  list: PriceBreakup[];
  loading: boolean;
  error: string | null;

  fetchAll: () => Promise<void>;
  createBreakup: (data: any) => Promise<void>;  // no DTO type here
  updateBreakup: (id: string, data: any) => Promise<void>;
  deleteBreakup: (id: string) => Promise<void>;
}

export const usePriceBreakupStore = create<PriceBreakupState>((set, get) => ({
  list: [],
  loading: false,
  error: null,

  fetchAll: async () => {
    try {
      set({ loading: true, error: null });
      const data = await PriceBreakupService.getAll();
      set({ list: data, loading: false });
    } catch (err: any) {
      set({ error: err.message || "Failed to fetch price breakup", loading: false });
    }
  },

  createBreakup: async (payload) => {
    try {
      const created = await PriceBreakupService.create(payload);
      set({ list: [...get().list, created] });
    } catch (err: any) {
      set({ error: err.message || "Failed to create price breakup" });
    }
  },

  updateBreakup: async (id, payload) => {
    try {
      const updated = await PriceBreakupService.update(id, payload);
      set({
        list: get().list.map((x) => (x.id === id ? updated : x)),
      });
    } catch (err: any) {
      set({ error: err.message || "Failed to update price breakup" });
    }
  },

  deleteBreakup: async (id) => {
    try {
      await PriceBreakupService.remove(id);
      set({
        list: get().list.filter((x) => x.id !== id),
      });
    } catch (err: any) {
      set({ error: err.message || "Failed to delete price breakup" });
    }
  },
}));
