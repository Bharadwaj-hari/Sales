import { AddRawMaterialData, UpdatRawMaterialData } from "../../pages/interface/configuration.interface";
import { createNewRawMaterial, getRawMaterials, updateRawMaterial } from "../../service/configuration.service";
import { handleRequest } from "util/store.helper";
import { create } from "zustand";

interface RawMaterialStore {
    rawMaterials: any,
    actions: {
        getRawMaterials: () => Promise<any>,
        createRawMaterial: (data: AddRawMaterialData) => Promise<any>,
        updateRawMaterial:(data:UpdatRawMaterialData)=>Promise<any>
    };
}



const useRawMaterialStore = create<RawMaterialStore>((set) => ({

    rawMaterials: null,

    actions: {

        createRawMaterial: async (data) => {
            return await handleRequest(set, async () => {
                const response = await createNewRawMaterial(data)
                return response
            }, '')
        },
        getRawMaterials: async () => {
            return await handleRequest(set, async () => {
                const response = await getRawMaterials()
                set({ rawMaterials: response })
                return response
            }, '')
        },
        updateRawMaterial:async (data)=>{
                    return await handleRequest(set,async ()=>{
                      const response = await updateRawMaterial(data)
                      return response 
                    },'')
                    
                }
    }
}));

export const useRawMaterialStoreActions = () => useRawMaterialStore((state) => state.actions);
export const useRawMaterialData = () => useRawMaterialStore((state) => state.rawMaterials);

