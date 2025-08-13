import Axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../config/url.config';
import { useAuthStore } from '../store/auth.store';
import { toast } from 'react-toastify';

function authRequestInterceptor(config: InternalAxiosRequestConfig) {
  const accessToken = useAuthStore.getState().accessToken;
  
  if (accessToken) {
    config.headers['Authorization'] = `Bearer ${accessToken}`;
  }
  
  if (config.headers) {
    config.headers.Accept = 'application/json';
  }

  config.withCredentials = true;
  
  return config;
}

// Function to handle refreshing the access token using the refresh token
async function refreshAccessToken() {
  try {
    const refreshToken = useAuthStore.getState().refreshToken
    const response = await Axios.post(`${API_BASE_URL}/auth/refresh`, { refresh_token: refreshToken });
 
    const { access_token, refresh_token } = response.data;
 
    useAuthStore.setState({accessToken:access_token})
    useAuthStore.setState({refreshToken:refreshToken})
    return access_token;
  } catch (error) {
   
    
    
    return null;
  }
}

export const api = Axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(authRequestInterceptor);
let retryCount =0;
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error) => {
    // const message = error.response?.data?.message || error.message;
    // console.log(message);

    if (error.response?.status === 401) {
      // If access token expired, attempt to refresh it
      const newAccessToken = await refreshAccessToken();
       retryCount++;

      if (newAccessToken&&retryCount<2) {
       
        error.config.headers['Authorization'] = `Bearer ${newAccessToken}`;
        return api(error.config);  // Retry the request with the new access token
      }

      
      
    }

    // return Promise.reject(error);
  }
);
