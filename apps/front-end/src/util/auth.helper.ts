import { jwtDecode } from "jwt-decode";

interface DecodeToken {
    role: string
}

export const getRoleFromToken = () => {
    const token = localStorage.getItem('accessToken') 
    if (!token) {
        throw new Error('access token not found !')
    }
    try {
        const decoded: DecodeToken = jwtDecode(token)
        return decoded.role
    } catch (error) {
        return error
    }
}