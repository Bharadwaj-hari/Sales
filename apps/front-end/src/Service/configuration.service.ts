import { CONFIGURATION_API_ENDPOINTS } from "../config/api.config"
import { api } from "../Service/api.service";


export const createNewRawMaterial = async (data) => {
    return await api.post(CONFIGURATION_API_ENDPOINTS.CREATE_NEW_RAW_MATERIAL, data)
}
export const getRawMaterials = async () => {
    return await api.get(CONFIGURATION_API_ENDPOINTS.GET_RAW_MATERIALS)
}
export const updateRawMaterial = async (data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.UPDATE_RAW_MATERIAL,data)
}
export const createNewProduct = async (data) => {
    return await api.post(CONFIGURATION_API_ENDPOINTS.CREATE_NEW_PRODUCT, data)
}
export const getProducts = async () => {
    return await api.get(CONFIGURATION_API_ENDPOINTS.GET_PRODUCTS)
}
export const updateProduct = async (data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.UPDATE_PRODUCT,data)
}

export const createNewPlant = async (data) => {
    return await api.post(CONFIGURATION_API_ENDPOINTS.CREATE_NEW_PLANT, data)
}
export const getPlants = async () => {
    return await api.get(CONFIGURATION_API_ENDPOINTS.GET_PLANTS)
}
export const updatePlant = async (data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.UPDATE_PLANT,data)
}
export const createNewLine = async (data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.CREATE_NEW_LINE,data)
}
export const createNewParameter = async(data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.CREATE_NEW_PARAMETER,data)
}
export const createNewParameterUnit = async (data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.CREATE_NEW_UNIT,data)
}
export const getAllParameterData=async()=>{
    return await api.get(CONFIGURATION_API_ENDPOINTS.GET_ALL_PARAMETERS)
}
export const updateLineData = async(data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.UPDATE_LINE,data)
}
export const updateLineStatus =async (data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.UPDATE_LINE_STATUS,data)
}
export const changeActiveUnit = async(data)=>{
    return await api.post(CONFIGURATION_API_ENDPOINTS.CHANGE_ACTIVE_UNIT,data)
}