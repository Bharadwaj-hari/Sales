import { create } from 'zustand';
import { getAllUsers, registerUser, getUserById, updateUser, deleteUser } from '../Service/user.service';
import { CreateUserData, UpdateUserPayload, User } from './store.interface';

interface UserStoreState {
  users: User[];
  currentUser: User | null;
  actions: {
    registerUser: (userData: CreateUserData) => Promise<any>;
    getAllUsers: () => Promise<void>;
    getUserById: (id: string) => Promise<void>;
    updateUser: (id: string, userData: UpdateUserPayload) => Promise<void>;
    deleteUser: (id: string) => Promise<void>;
  };
}

export const useUserStore = create<UserStoreState>((set) => ({
  users: [],
  currentUser: null,
  actions: {
    registerUser: async (userData) => {
      const res = await registerUser(userData);
      return res;
    },
    getAllUsers: async () => {
      const res: any = await getAllUsers();
       console.log("📌 Data returned from API (getAllUsers):", res);
      set({ users: res });
    },
    getUserById: async (id) => {
      const res = await getUserById(id);
      set({ currentUser: res.data });
    },
   updateUser: async (id, userData) => {
  await updateUser(id, userData);
  const res: any = await getAllUsers(); // full users again
  set({ users: res });
},

    deleteUser: async (id) => {
      await deleteUser(id);
      set((state) => ({
        users: state.users.filter((u) => u.id !== id),
        currentUser: state.currentUser?.id === id ? null : state.currentUser,
      }));
    },
  },
}));

export const useUsers = () => useUserStore((state) => state.users);
export const useCurrentUser = () => useUserStore((state) => state.currentUser);
export const useUserActions = () => useUserStore((state) => state.actions);
