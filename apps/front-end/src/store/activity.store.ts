// src/store/activity.store.ts
import { create } from "zustand";
import ActivityService, { Activity, CreateActivityDto } from "../Service/activity.service";

interface ActivityState {
  activities: Activity[];
  loading: boolean;
  error: string | null;
  fetchActivities: (relationId: string) => Promise<void>;
  addActivity: (data: CreateActivityDto) => Promise<void>;
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  activities: [],
  loading: false,
  error: null,

  fetchActivities: async (relationId: string) => {
    try {
      set({ loading: true, error: null });
      const data = await ActivityService.getActivitiesByRelation(relationId);
      console.log('activity data',data);
      set({ activities: data, loading: false });
    } catch (err: any) {
      set({ error: err.message || "Failed to fetch activities", loading: false });
    }
  },

  addActivity: async (data: CreateActivityDto) => {
    try {
      const newActivity = await ActivityService.createActivity(data);
      set({ activities: [newActivity, ...get().activities] }); // prepend new activity
    } catch (err: any) {
      set({ error: err.message || "Failed to create activity" });
    }
  },
}));
