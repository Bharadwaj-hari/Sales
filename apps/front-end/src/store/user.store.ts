import { create } from 'zustand';
import axios from 'axios';
import { getAllUsers, registerUser } from '../service/user.service';
import { CreateUserData, UpdateUserPayload, User } from './store.interface';



interface UserStoreState {
  users: User[];
  currentUser: User | null;
  actions: {
    registerUser: (userData: CreateUserData) => Promise<any>;
    getAllUsers: () => Promise<any>;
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
      return res
    },
    getAllUsers: async () => {
      const res: any = await getAllUsers();
      set({ users: res });
    },
    getUserById: async (id) => {
      const res = await axios.get(`/users/${id}`);
      set({ currentUser: res.data });
    },
    updateUser: async (id, userData) => {
      const res = await axios.put(`/users/${id}`, userData);
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? res.data : u)),
        currentUser: res.data,
      }));
    },
    deleteUser: async (id) => {
      await axios.delete(`/users/${id}`);
      set((state) => ({
        users: state.users.filter((u) => u.id !== id),
        currentUser: state.currentUser?.id === id ? null : state.currentUser,
      }));
    },
    // getAllRoles:async()=>{
    //   const res = await getAllRoles()
    // }
  },
}));

export const useUsers = () => useUserStore((state) => state.users);
export const useCurrentUser = () => useUserStore((state) => state.currentUser);
export const useUserActions = () => useUserStore((state) => state.actions);
