// store/action.store.ts
import { create } from 'zustand';
import { useUserStore } from './user.store';
import axios from 'axios';

export interface Action {
  id: string;
  name: string;
  description?: string;
}

export interface ActionUser {
  id: string;
  email: string;
  role: string;
  action: string;
  userId: string;
}

interface ActionStoreState {
  actions: Action[]; // the array
  actionUsers: ActionUser[];
  loading: boolean;
  error: string | null;
  actionsApi: {      // methods
    fetchActions: () => Promise<void>;
    fetchActionUsers: () => Promise<void>;
    assignUsersToAction: (action: string, userIds: string[]) => Promise<void>;
    removeActionUser: (actionUserId: string) => Promise<void>;
  };
}


// Mock API calls - replace with your actual API
const mockFetchActions = async (): Promise<Action[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        { id: "DO_CREATED", name: "DO Created here", description: "Users who can create Delivery Orders" },
        { id: "APPROVAL_OF_PAYMENT", name: "Approval of Payment", description: "Users who can approve payments" },
        { id: "APPROVAL_OF_LINE_ITEM", name: "Approval of Line Item", description: "Users who can approve line items" },
      ]);
    }, 500);
  });
};

const mockFetchActionUsers = async (): Promise<ActionUser[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        { id: "1", email: "admin@example.com", role: "Admin", action: "DO_CREATED", userId: "1" },
        { id: "2", email: "approver@example.com", role: "Approver", action: "APPROVAL_OF_PAYMENT", userId: "2" },
      ]);
    }, 500);
  });
};

const mockAssignUsersToAction = async (action: string, userIds: string[]): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`Assigned users ${userIds} to action ${action}`);
      resolve();
    }, 500);
  });
};

const mockRemoveActionUser = async (actionUserId: string): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`Removed action user ${actionUserId}`);
      resolve();
    }, 500);
  });
};

export const useActionStore = create<ActionStoreState>((set, get) => ({
  actions: [],
  actionUsers: [],
  loading: false,
  error: null,
  actionsApi: {
    fetchActions: async () => {
      set({ loading: true, error: null });
      try {
        const actions = await mockFetchActions();
        set({ actions, loading: false });
      } catch (error: any) {
        set({ error: error.message, loading: false });
      }
    },
    fetchActionUsers: async () => {
      set({ loading: true, error: null });
      try {
        const actionUsers = await mockFetchActionUsers();
        set({ actionUsers, loading: false });
      } catch (error: any) {
        set({ error: error.message, loading: false });
      }
    },
    assignUsersToAction: async (action: string, userIds: string[]) => {
      set({ loading: true, error: null });
      try {
        await mockAssignUsersToAction(action, userIds);
        const { users } = useUserStore.getState();
        const newActionUsers: ActionUser[] = userIds.map(userId => {
          const user = users.find(u => u.id === userId);
          return {
            id: `temp-${Date.now()}-${userId}`,
            email: user?.email || '',
            role: user?.role || '',
            action,
            userId
          };
        });
        set(state => ({
          actionUsers: [...state.actionUsers, ...newActionUsers],
          loading: false
        }));
        get().actionsApi.fetchActionUsers();
      } catch (error: any) {
        set({ error: error.message, loading: false });
        throw error;
      }
    },
    removeActionUser: async (actionUserId: string) => {
      set({ loading: true, error: null });
      try {
        await mockRemoveActionUser(actionUserId);
        set(state => ({
          actionUsers: state.actionUsers.filter(au => au.id !== actionUserId),
          loading: false
        }));
      } catch (error: any) {
        set({ error: error.message, loading: false });
        throw error;
      }
    }
  }
}));

export const useActions = () => useActionStore((state) => state.actions);
export const useActionUsers = () => useActionStore((state) => state.actionUsers);
export const useActionLoading = () => useActionStore((state) => state.loading);
export const useActionError = () => useActionStore((state) => state.error);
export const useActionActions = () => useActionStore((state) => state.actionsApi);
