import { KANBAN_API_ENDPOINTS } from "../config/api.config"
import { api } from "./api.service"
import { CreateKanbanColumnData, CreateKanbanTaskData } from "store/store.interface"


export const createTask = async(CreateTaskData: CreateKanbanTaskData) => {
    return await api.post(KANBAN_API_ENDPOINTS.CREATE_TASK, CreateTaskData)
}
export const createNewColumn  = async(CreateColumnData:CreateKanbanColumnData)=>{
    return api.post(KANBAN_API_ENDPOINTS.CREATE_COLUMN,CreateColumnData)
}