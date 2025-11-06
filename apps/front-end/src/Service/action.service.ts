import { api } from "./api.service";
import { ACTIONS_API_ENDPOINTS } from '../config/api.config';

export interface ActionItem {
  id: string;
  name: string;
  label?: string;
  description?: string;
  action?: string;
  levels?: any[];
}

export interface ActionAssignment {
  actionId: string;
  levels: ActionLevel[];
}

export interface ActionLevel {
  id: string;
  name: string;
  users: any[];
}

export interface ActionFormData {
  action: string;
  label: string;
  description: string;
}

class ActionService {
  // Get all actions
  async getActions(): Promise<ActionItem[]> {
    try {
      const response = await api.get<ActionItem[]>(ACTIONS_API_ENDPOINTS.GET_ACTIONS);
      return response;
    } catch (error) {
      console.error('Failed to fetch actions:', error);
      throw error;
    }
  }

  // Get assigned actions
 async getAssignedActions(): Promise<ActionAssignment[]> {
    try {
      // Assuming you have an endpoint for email configurations
      const response = await api.get<ActionAssignment[]>(ACTIONS_API_ENDPOINTS.GET_ASSIGNED_ACTIONS);
      return (response || []).map(item => ({
        actionId: item.actionId || item.id,
        levels: item.levels || [],
      }));
    } catch (error) {
      console.error('Failed to load assigned actions:', error);
      throw error;
    }
  }
  // Create new action
   async createAction(actionData: ActionFormData): Promise<ActionItem> {
    try {
      const response = await api.post<ActionItem>(ACTIONS_API_ENDPOINTS.GET_ACTIONS, actionData);
      return response;
    } catch (error) {
      console.error('Failed to create action:', error);
      throw error;
    }
  }

   async createBulkActions(actionsData: ActionFormData[]): Promise<ActionItem[]> {
    try {
      const createPromises = actionsData.map(action =>
        api.post<ActionItem>(ACTIONS_API_ENDPOINTS.GET_ACTIONS, action)
      );
      const responses = await Promise.all(createPromises);
      return responses.map(response => response);
    } catch (error) {
      console.error('Failed to create bulk actions:', error);
      throw error;
    }
  }

  // Update action
 async updateAction(id: string, actionData: Partial<ActionFormData>): Promise<ActionItem> {
    try {
      const response = await api.patch<ActionItem>(`${ACTIONS_API_ENDPOINTS.GET_ACTIONS}/${id}`, actionData);
      return response;
    } catch (error) {
      console.error('Failed to update action:', error);
      throw error;
    }
  }

  // Delete action
  async deleteAction(id: string): Promise<void> {
    try {
      await api.delete(`${ACTIONS_API_ENDPOINTS.GET_ACTIONS}/${id}`);
    } catch (error) {
      console.error('Failed to delete action:', error);
      throw error;
    }
  }

  async saveActionAssignment(assignment: {
    action: string;
    levels: any[];
  }): Promise<void> {
    try {
      await api.post("/email-config", {
        action: assignment.action,
        levels: assignment.levels.map(level => ({
          name: level.name,
          users: level.users.map((user: any) => user.id),
        })),
      });
    } catch (error) {
      console.error('Failed to save action assignment:', error);
      throw error;
    }
  }


// In your ActionService - update saveBulkAssignments method
async saveBulkAssignments(assignments: any[]): Promise<void> {
  try {
    const savePromises = assignments.map(assignment => {
      // Handle both 'teams' (for Order Creation) and 'levels' (for other actions)
      const payload: any = { action: assignment.action };
      
      if (assignment.teams) {
        payload.teams = assignment.teams.map((team: any) => ({
          name: team.name,
          users: team.users
        }));
      } else if (assignment.levels) {
        payload.levels = assignment.levels.map((level: any) => ({
          name: level.name,
          users: level.users
        }));
      }
      
      return api.post("/email-config", payload);
    });
    
    await Promise.all(savePromises);
  } catch (error) {
    console.error('Failed to save bulk assignments:', error);
    throw error;
  }
}
}

export const actionService = new ActionService();