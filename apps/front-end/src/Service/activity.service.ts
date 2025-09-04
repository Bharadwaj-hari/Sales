import {api} from "./api.service"; // axios wrapper
import { ACTIVITY_API_ENDPOINTS } from "../config/api.config";

export interface Activity {
  id: string;
  activityUserId: string;
  activityName: string;
  dateTime: string;
  comment?: string;
  relationId: string;
}

export interface CreateActivityDto {
  activityUserId: string;
  activityName: string;
  comment?: string;
  relationId: string;
}

const ActivityService = {

  async createActivity(data: CreateActivityDto): Promise<Activity> {
    const response = await api.post<Activity>(
      ACTIVITY_API_ENDPOINTS.CREATE_ACTIVITY,
      data
    );
    return response.data;
  },

  async getAllActivities(): Promise<Activity[]> {
    const response = await api.get<Activity[]>(
      ACTIVITY_API_ENDPOINTS.GET_ACTIVITIES
    );
    return response.data;
  },

  async getActivitiesByRelation(relationId: string): Promise<Activity[]> {
    const response = await api.get<Activity[]>(
      ACTIVITY_API_ENDPOINTS.GET_ACTIVITIES_BY_RELATION(relationId)
    );
    return response.data;
  },
};

export default ActivityService;
