import { AddLineData, AddPlantData, UpdateLineData, UpdateLineStatusData, UpdatePlantData } from "../../pages/interface/configuration.interface";
import { createNewPlant, getPlants, updatePlant, createNewLine, updateLineData, updateLineStatus } from "../../Service/configuration.service";
import { handleRequest } from "../../util/store.helper";
import { create } from "zustand";

interface PlantStore {
    plants: any,
    actions: {
        getPlants: () => Promise<any>,
        createPlant: (data: AddPlantData) => Promise<any>
        updatePlant: (data: UpdatePlantData) => Promise<any>,
        createLine: (data: AddLineData) => Promise<any>,
        updateLine: (data: UpdateLineData) => Promise<any>,
        updateLineStatus:(data:UpdateLineStatusData)=>Promise<any>
    };
}



const usePlantStore = create<PlantStore>((set) => ({

    plants: null,

    actions: {

        createPlant: async (data) => {
            return await handleRequest(set, async () => {
                const response = await createNewPlant(data)
                return response
            }, '')
        },
        getPlants: async () => {
            return await handleRequest(set, async () => {
                const response = await getPlants()
                console.log(response)
                set({ plants: response })
                return response
            }, '')
        },
        updatePlant: async (data) => {
            return await handleRequest(set, async () => {
                const response = await updatePlant(data)
                return response
            }, '')

        },
        createLine: async (data) => {
            return await handleRequest(set, async () => {
                const response = await createNewLine(data)
                return response
            }, '')
        },
        updateLine: async (data) => {
            return await handleRequest(set, async () => {
                const response = await updateLineData(data)
                return response
            }, '')
        },
        updateLineStatus: async (data) => {
            return await handleRequest(set, async () => {
                const response = await updateLineStatus(data)
                return response
            }, '')
        }
    }
}));

export const usePlantStoreActions = () => usePlantStore((state) => state.actions);
export const usePlantData = () => usePlantStore((state) => state.plants);
