import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { notification } from "antd";
import { checkEmail } from "../Service/auth.service";
import { listActionsAndUrls } from "../util/role.helper";

interface IUser {
  id: string;
  email: string;
  role: string;
  wallet?: number;
  accessInfo: any[];
}

interface IAuthState {
  user: IUser;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;


  actions: {
    checkUserAndRedirect: (email: string) => Promise<void>;
    setUserFromAzure: (response: any) => void;
    logout: () => void;
  };
}

export const useAuthStore = create<IAuthState>()(
  persist(
    (set) => ({
      user: { id: "", email: "", role: "", accessInfo: [] },
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      error: null,

      actions: {
        // Step 1: check user in DB, then redirect
       checkUserAndRedirect: async (email: string) => {
  set({ isLoading: true });
  try {
    const response: any = await checkEmail(email);
    console.log("checkEmail response:", response);

    if (response?.success) {
      window.location.href = `${import.meta.env.VITE_API_BASE_URL}/auth/azure`;
    } else {
      notification.error({ message: "User not found", duration: 2 });
    }
  } catch (err) {
    notification.error({ message: "Failed to check user", duration: 2 });
  } finally {
    set({ isLoading: false });
  }
},


        // Step 2: after Azure callback
        setUserFromAzure: (response: any) => {
          const user = response.user;
          let accessInfo: any[] = [];
          accessInfo = listActionsAndUrls(user);
          set({
            user: {
              id: user.id,
              email: user.email,
              role: user.role,
              accessInfo,
            },
            accessToken: response.access_token,
            refreshToken: response.refresh_token,
          });
          notification.success({ message: "Login successful!", duration: 2 });
        },

        logout: () => {
          set({
            user: { id: "", email: "", role: "", accessInfo: [] },
            accessToken: null,
            refreshToken: null,
            error: null,
          });
          localStorage.clear();
          notification.success({ message: "Logged out successfully!", duration: 2 });
        },
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    }
  )
);

// Select only user info
export const useUserInfo = () => useAuthStore((state) => state.user);

// Select only actions
export const useAuthActions = () => useAuthStore((state) => state.actions);

