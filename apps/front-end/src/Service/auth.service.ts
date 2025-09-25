import { AUTH_API_ENDPOINTS } from "../../src/config/api.config"
import { api } from "../Service/api.service"

export const getOtp = async (email: string) => {
  const response = await api.post(AUTH_API_ENDPOINTS.GET_OTP, { email });
  return response; // return only data
}

export const verifyOtp = async (email: string, otp: number) => {
  const response = await api.post(AUTH_API_ENDPOINTS.VERIFY_OTP, { email, otp });
  console.log('response service',response)
  return response; // return only data
}





