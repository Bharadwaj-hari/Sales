import { create } from "zustand";

type SidebarState = {
  activeMenu: string | null; 
  actions: {
    setActiveMenu: (menu: string) => void; 
  };
};

const useSidebarStore = create<SidebarState>((set) => ({
  activeMenu: null, 
  actions: {
    setActiveMenu: (menu: string) => {
      set({ activeMenu: menu });
    },
  },
}));
export const useActiveMenu = ()=>useSidebarStore((state)=>state.activeMenu)
export const useSidebarActions = () => useSidebarStore((state) => state.actions);

export default useSidebarStore;
