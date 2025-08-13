import { USER_API_ENDPOINTS } from "../config/api.config"
import { api } from "./api.service"


export const registerUser = async (data) => {
    return await api.post(USER_API_ENDPOINTS.REGISTER_USER, data)
}
export const getAllUsers = async () => {
    return await api.get(USER_API_ENDPOINTS.GET_USERS)
}
export const getUserById = async (id) => {
    return await api.get(`${USER_API_ENDPOINTS.GET_USER_BY_ID}/${id}`)
}
export const updateUser = async (id, data) => {
    return await api.put(`${USER_API_ENDPOINTS.UPDATE_USER}/${id}`, data)
}
export const deleteUser = async (id) => {
    return await api.delete(`${USER_API_ENDPOINTS.DELETE_USER}/${id}`)
}
// export const getAllRoles = async()=>{
//     return await api.get(`${USER_API_ENDPOINTS.GET_ALL_ROLES}`)
// }