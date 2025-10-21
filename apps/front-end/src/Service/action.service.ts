import {api} from "./api.service";
import { ACTIONS_API_ENDPOINTS } from '../config/api.config';

export interface ActionItem {
  id: string;
  name: string;
}

export const fetchActions = async (): Promise<ActionItem[]> => {
  try {
    const response = await api.get<ActionItem[]>(ACTIONS_API_ENDPOINTS.GET_ACTIONS);
    console.log('response',response);
    return response;
  } catch (error) {
    console.error('Failed to fetch actions:', error);
    return [];
  }
};
