import { create } from "zustand";
import { getOtp as getOtpApi, verifyOtp as verifyOtpApi } from "../Service/auth.service";
import { createJSONStorage, persist } from "zustand/middleware";
import { notification } from "antd";
import { listActionsAndUrls } from "../util/role.helper";
import { userInfo } from "os";
import { ssoLogout } from "Service/sso.service";
import { groupFrontEndRoutes } from "util/groupFrontend.roles";

// Define User and AuthState interfaces
interface IUser {
  id: string;
  email: string;
  role: string;
  wallet?: number;
   sso:boolean;
  accessInfo: any[];
}

interface IAuthState {
  user: IUser;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
  sentOtpSuccess: boolean;
 
  verifyOtpSuccess: boolean;

  actions: {
    sentOtp: (email: string) => Promise<void>;
    verifyOtp: (email: string, otp: number) => Promise<void>;
    logout: () => void;
    setTokens: (accessToken: string, refreshToken: string,email:string) => void;
  };
}

export const useAuthStore = create<IAuthState>()(
  persist(
    (set) => ({
      user: {
        id: "",
        email: "",
        role: "",
        accessInfo: [],
        sso:false,
      },

      accessToken: null,
      refreshToken: null,
      isLoading: false,
      error: null,
      sentOtpSuccess: false,
      verifyOtpSuccess: false,
      actions: {
        // Send OTP
        sentOtp: async (email: string) => {
          await handleRequest(async () => {
            const response: any = await getOtpApi(email);

            if (response?.success) {
              set({ sentOtpSuccess: true });
              notification.success({ message: "OTP sent successfully!", duration: 2 });
            } else {
              notification.error({ message: response.message, duration: 2 });
            }
          }, "Failed to send OTP");
        },

        setTokens: (accessToken: string, refreshToken: string,user:any) => {
                let access=groupFrontEndRoutes(user.access)
          set({ accessToken, refreshToken, user: {...user,sso:true,accessInfo:access}} );
        },

        // Verify OTP
        verifyOtp: async (email: string, otp: number) => {
          await handleRequest(async () => {
            const response: any = await verifyOtpApi(email, otp);
            const data = response.data;
          

            console.log(data, "response.data");

            console.log(response.success, "response");
            console.log(response.user, "user");

            if (response.success === true) {
              const user = response.user;
                let access=groupFrontEndRoutes(user.access)
              const safeUser = {
                ...user,
                firstName: user.firstName || "",
                lastName: user.lastName || ""
              };




              set({
                user: {
                  id: user.id,
                  email: user.email,
                  role: user.role,
                  accessInfo:access as any,
                  sso:false
                },
                accessToken: response.access_token,
                refreshToken: response.refresh_token,
                verifyOtpSuccess: true,
              });

              notification.success({
                message: "OTP verified successfully!",
                duration: 2,
              });
            } else {
              notification.error({ message: response.message, duration: 2 });
            }
          }, "Failed to verify OTP");
        },

        // Logout
        logout: () => {
        
              localStorage.clear();

          
              sessionStorage.clear();

    // ✅ Clear cookies
                document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(/=.*/, "=;expires=" + new Date(0).toUTCString() + ";path=/");
    });

    // ✅ (Optional) Clear IndexedDB
    if (window.indexedDB && indexedDB.databases) {
      indexedDB.databases().then((dbs) => {
        dbs.forEach((db) => indexedDB.deleteDatabase(db.name!));
      });
    }


    if ('caches' in window) {
  caches.keys().then(names => {
    names.forEach(name => caches.delete(name));
  });
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => {
    registrations.forEach(reg => reg.unregister());
  });
}

          set((state) => {

    if (state.user.sso) {

      ssoLogout();
      // Handle SSO-specific logout logic
    }

    return ({
            user: {
              id: "",
              email: "",
              role: "",
              accessInfo: [],
              sso:false
            },
            accessToken: null,
            refreshToken: null,
            error: null,
            sentOtpSuccess: false,
            verifyOtpSuccess: false,
          }
        )})
          
    
          notification.success({ message: "Logged out successfully!", duration: 2 });
        },
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        if (state.accessToken)

          return ({
            user: state.user,
            refreshToken: state.refreshToken,
            accessToken: state.accessToken,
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



