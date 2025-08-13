import { create } from "zustand";

interface GlobaleState {
    orderTimeOutStatus:boolean;
    actions: {
        changeTimeoutStatus: (status: boolean) => void
    }
}

export const useGlobalStore = create<GlobaleState>((set) => ({
    orderTimeOutStatus: false,
    actions: {
        changeTimeoutStatus: async (status: boolean) => {
            set({ orderTimeOutStatus: status })
        }
    }
}))

export const useOrderTimeOutStatus = () => useGlobalStore((state) => state.orderTimeOutStatus)