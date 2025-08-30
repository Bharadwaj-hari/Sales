
import { IAddParameterData, IAddParameterUnitData } from "../../pages/interface/configuration.interface";
import { changeActiveUnit, createNewParameter, createNewParameterUnit, getAllParameterData } from "../../Service/configuration.service";
import { handleRequest } from "../../util/store.helper";
import { create } from "zustand";

interface UnitStore {
    parameters: any,
    actions: {
        createParameter: (data:IAddParameterData) => Promise<any>,
        createParameterUnit:(data:IAddParameterUnitData)=>Promise<any>,
        getAllParameters:()=>Promise<any>,
        changeActiveUnitForParameter:(data)=>Promise<any>
    };
}

const useUnitStore = create<UnitStore>((set) => ({
    parameters: null,
    actions: {
        createParameter: async (data) => {
            return await handleRequest(set, async () => {
                const response = await createNewParameter(data)
                console.log(response)
                return response
            }, '')
        },
        createParameterUnit: async (data) => {
            return await handleRequest(set, async () => {
                const response = await createNewParameterUnit(data)
                return response
            }, '')
        },
        getAllParameters:async()=>{
               return await handleRequest(set, async () => {
                const response = await getAllParameterData()
                set({parameters:response})
            }, '')
        },
        changeActiveUnitForParameter:async(data)=>{
            return await handleRequest(set,async()=>{
                 const response = await changeActiveUnit(data)
                 return response
            },'')
        }
    }
}));

export const useUnitStoreActions = () => useUnitStore((state) => state.actions);
export const useParameterData = () => useUnitStore((state) => state.parameters);
