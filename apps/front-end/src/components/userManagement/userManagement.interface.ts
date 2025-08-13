
export interface CreateUserData {
  email: string;
  firstName: string;
  lastName?: string;
  active?: boolean;
  lastLoggedIn?: string; 
  createdBy?: string;
  roleId?: string;
}