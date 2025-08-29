import { create } from 'zustand';
import axios from 'axios';
import { getBomDetails } from 'Service/material.service';

 interface BomDetail {
  alternative_bom: string;
  bom_description: string;
  bom_number: string;
  bom_usage: string;
  component_description: string;
  component_item_no: string;
  component_material: string;
  component_qty: string;
  component_uom: string;
  item_category: string;
  material_description: string;
  material_no: string;
  plant: string;
  valid_from: string; // could be Date if parsed
  valid_to: string;   // could be Date if parsed
}
interface BomState {
  bomData: BomDetail[] | null;
  loading: boolean;
  error: string | null;
  actions:{
    fetchBomData: (materialCode: string) => Promise<void>
   };
}

export const useBomStore = create<BomState>((set) => ({
  bomData: null,
  loading: false,
  error: null,
  actions:{
  fetchBomData: async (materialCode: string) => {
    set({ loading: true, error: null });
    try {
         const res = await getBomDetails(materialCode) // call backend
           set({ bomData: (res.data as BomDetail[]), loading: false });
    }  catch (err: any) {
              set({ error: err.message, loading: false });
    }
           },
     }
}));

export const BomData=()=>useBomStore((state)=>state.bomData)
export const BomActions=()=> useBomStore((state)=>state.actions)
