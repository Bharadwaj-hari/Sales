import { Priority } from "constants/kanbanView.config";

export interface CreateUserData {
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  roleName: string; 
  createdBy: string;
  active: boolean;
}
export interface UpdateUserData {
  email?: string;
  firstName?: string;
  lastName?: string;
  active?: boolean;
  modifiedBy?: string;
  createdBy?: string;
  roleId?: string;
}
export interface UpdateUserPayload {
  id: string;
  data: UpdateUserData;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName?: string;
  active?: boolean;
  lastLoggedIn?: Date;
  createdAt: Date;
  createdBy: string;
  modifiedAt: Date;
  modifiedBy?: string;
  role: {
    id: string;
    name: string;
  };
}

export interface CreateKanbanTaskData{
  columnId:string;
  title: string;
  description?: string;
  priority:Priority;
  dueDate:string;
}

export interface CreateKanbanColumnData {
  title:string;
  maxTasks?:number;
}
