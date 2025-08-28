import { create } from "zustand";
import { getOtp, verifyOtp } from "../Service/auth.service";
import { createJSONStorage, persist } from "zustand/middleware";
import { notification } from "antd";
import { listActionsAndUrls } from "../util/role.helper";

// Define User and AuthState interfaces
interface IUser {
  id: string;
  email: string;
  name: string;
  role: string;
  wallet?: number;
  accessInfo: any[];
}

interface IAuthState {
  user: IUser;
  accessToken: string | null;
  refreshToken:string|null;
  isLoading: boolean;
  error: string | null;
  sentOtpSuccess: boolean;
  verifyOtpSuccess: boolean;

  actions: {
    sentOtp: (email: string) => Promise<void>;
    verifyOtp: (email: string, otp: number) => Promise<void>;
    logout: () => void;
  };
}

export const useAuthStore = create<IAuthState>()(
  persist(
    (set) => ({
      user: {
        id: "",
        email: "",
        role: "",
        name: "",
        accessInfo: []
      },

      accessToken: null,
      refreshToken:null,
      isLoading: false,
      error: null,
      sentOtpSuccess: false,
      verifyOtpSuccess: false,
      actions: {
        // Send OTP
        sentOtp: async (email: string) => {
          await handleRequest(async () => {
            const response: any = await getOtp(email);

            if (response?.success) {
              set({ sentOtpSuccess: true });
              notification.success({ message: "OTP sent successfully!", duration: 2 });
            } else {
              notification.error({ message: response.message, duration: 2 });
            }
          }, "Failed to send OTP");
        },

        // Verify OTP
        verifyOtp: async (email: string, otp: number) => {
          await handleRequest(async () => {
            const response: any = await verifyOtp(email, otp);
            
            if (response.success==true) {
              const user = response.user;

              let accessInfo = listActionsAndUrls(user);

              set({
                user: {
                  ...user,
                  accessInfo,
                  role: user.role.name
                },
                accessToken: response.access_token,
                refreshToken:response.refresh_token,
                verifyOtpSuccess: true,
              });
              notification.success({ message: "OTP verified successfully!", duration: 2 });
            }else{
              notification.error({ message: response.message, duration: 2 });
            }
          }, "Failed to verify OTP");
        },

      



        // Logout
        logout: () => {
          set({
            user: {
              id: "",
              email: "",
              role: "",
              name: "",
              accessInfo: []
            },
            accessToken: null,
            refreshToken:null,
            error: null,
            sentOtpSuccess: false,
            verifyOtpSuccess: false,
          });
          localStorage.clear();
          notification.success({ message: "Logged out successfully!", duration: 2 });
        },
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
       if(state.accessToken)
        
        return ({
        user: state.user,
        refreshToken:state.refreshToken,
        accessToken:state.accessToken,
        sentOtpSuccess: state.sentOtpSuccess,
        verifyOtpSuccess: state.verifyOtpSuccess,
      })
    
    },
    }
  )
);

const handleRequest = async <T>(
  callback: () => Promise<T>,
  errorMessage: string
): Promise<T | null> => {
  useAuthStore.setState({ isLoading: true, error: null });
  try {
    const result = await callback();
    return result;
  } catch (error) {
    useAuthStore.setState({ error: errorMessage });
    notification.error({ message: errorMessage, duration: 3 });
    return null;
  } finally {
    useAuthStore.setState({ isLoading: false });
  }
};

// Export custom hooks for selective state
export const useIsLoading = () => useAuthStore((state) => state.isLoading);
export const useError = () => useAuthStore((state) => state.error);
export const useSentOtpSuccess = () => useAuthStore((state) => state.sentOtpSuccess);
export const useVerifyOtpSuccess = () => useAuthStore((state) => state.verifyOtpSuccess);

export const useUserInfo = () => useAuthStore((state) => state.user);

export const useAuthActions = () => useAuthStore((state) => state.actions);



