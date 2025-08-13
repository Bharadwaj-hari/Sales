import { AUTH_API_ENDPOINTS } from "../../src/config/api.config"
import { api } from "../service/api.service"


export const getOtp = async (email: string) => {
    return await api.post(AUTH_API_ENDPOINTS.GET_OTP, { email })
}
export const verifyOtp = async (email: string, otp: number) => {
    return await api.post(AUTH_API_ENDPOINTS.VERIFY_OTP, { email, otp })
}


