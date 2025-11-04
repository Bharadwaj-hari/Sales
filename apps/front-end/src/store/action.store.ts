import { create } from 'zustand';
import { toast } from 'react-toastify';
import { actionService, ActionItem, ActionAssignment, ActionFormData } from '../Service/action.service';

interface ActionState {
  // State
  actions: ActionItem[];
  assignedActions: ActionAssignment[];
  loading: boolean;
  
  // Actions
  loadActions: () => Promise<void>;
  loadAssignedActions: () => Promise<void>;
  createAction: (actionData: ActionFormData) => Promise<void>;
  createBulkActions: (actionsData: ActionFormData[]) => Promise<void>;
  updateAction: (id: string, actionData: Partial<ActionFormData>) => Promise<void>;
  deleteAction: (id: string) => Promise<void>;
  saveAssignments: (assignments: any[]) => Promise<void>;
  
  // Helper getters
  getAssignedAction: (actionId: string) => ActionAssignment | undefined;
  getActionName: (actionId: string) => string;
}

export const useActionStore = create<ActionState>((set, get) => ({
  // Initial state
  actions: [],
  assignedActions: [],
  loading: false,

  // Load all actions
  loadActions: async () => {
    set({ loading: true });
    try {
      const actions = await actionService.getActions();
      set({ actions });
    } catch (error) {
      console.error('Failed to load actions:', error);
      toast.error('Failed to load actions');
    } finally {
      set({ loading: false });
    }
  },

  // Load assigned actions
  loadAssignedActions: async () => {
    try {
      const assignedActions = await actionService.getAssignedActions();
      set({ assignedActions });
    } catch (error) {
      console.error('Failed to load assigned actions:', error);
      toast.error('Failed to load assigned actions');
    }
  },

  // Create single action
  createAction: async (actionData: ActionFormData) => {
    set({ loading: true });
    try {
      const newAction = await actionService.createAction(actionData);
      set(state => ({ 
        actions: [...state.actions, newAction],
        loading: false 
      }));
      toast.success('Action created successfully');
    } catch (error) {
      set({ loading: false });
      toast.error('Failed to create action');
      throw error;
    }
  },



  // Create bulk actions
  createBulkActions: async (actionsData: ActionFormData[]) => {
    set({ loading: true });
    try {
      const newActions = await actionService.createBulkActions(actionsData);
        const refreshedActions = await actionService.getActions();
     set({ 
      actions: refreshedActions,
      loading: false 
    });
      toast.success(`Successfully created ${newActions.length} action(s)`);
    } catch (error) {
      set({ loading: false });
      toast.error('Failed to create actions');
      throw error;
    }
  },

  // Update action
 updateAction: async (id: string, actionData: Partial<ActionFormData>) => {
  set({ loading: true });
  try {
    await actionService.updateAction(id, actionData);
    
    // Refresh actions from backend
    const refreshedActions = await actionService.getActions();
    
    set({
      actions: refreshedActions,
      loading: false
    });
    
    toast.success('Action updated successfully');
  } catch (error) {
    set({ loading: false });
    toast.error('Failed to update action');
    throw error;
  }
},

  // Delete action
  deleteAction: async (id: string) => {
    set({ loading: true });
    try {
      await actionService.deleteAction(id);
      set(state => ({
        actions: state.actions.filter(action => action.id !== id),
        assignedActions: state.assignedActions.filter(assignment => assignment.actionId !== id),
        loading: false
      }));
      toast.success('Action deleted successfully');
    } catch (error) {
      set({ loading: false });
      toast.error('Failed to delete action');
      throw error;
    }
  },

  // Save assignments
// In your saveAssignments function:
// In your store (action.store.ts), update the saveAssignments function:
saveAssignments: async (assignments: any[]) => {
  set({ loading: true });
  try {
    await actionService.saveBulkAssignments(assignments);
    
    // Refresh both actions and assigned actions to get complete data
    const [refreshedActions, refreshedAssignedActions] = await Promise.all([
      actionService.getActions(),
      actionService.getAssignedActions()
    ]);
    
    set({ 
      actions: refreshedActions,
      assignedActions: refreshedAssignedActions,
      loading: false 
    });

    toast.success(`Successfully saved ${assignments.length} assignment(s)!`);
  } catch (error) {
    set({ loading: false });
    toast.error('Failed to save action assignments');
    throw error;
  }
},
  // Helper: Get assigned action by ID
  getAssignedAction: (actionId: string) => {
    const { assignedActions } = get();
    return assignedActions.find(
      a => a.action?.id === actionId || a.actionId === actionId
    );
  },

  // Helper: Get action name by ID
  getActionName: (actionId: string) => {
    const { actions } = get();
    const action = actions.find(a => a.id === actionId);
    return action?.label || action?.name || actionId;
  },
}));