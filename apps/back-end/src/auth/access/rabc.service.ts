import { Injectable } from '@nestjs/common';
import { rbacConfig } from '../../config/rabc.config';

export interface Role {
  name: string;
  description: string;
  permissions: string[];
  pages: string[];
}

export interface GlobalDecorator {
  description: string;
  requiredRoles: string[];
}

@Injectable()
export class RbacService {
  private readonly roles: Record<string, Role>;
  private readonly globalDecorators: Record<string, GlobalDecorator>;

  constructor() {
    this.roles = rbacConfig.roles;
    this.globalDecorators = rbacConfig.globalDecorators;
  }

  // Get all roles
  getAllRoles(): Role[] {
    return Object.values(this.roles);
  }

  // Get a specific role
  getRole(roleName: string): Role | undefined {
    return this.roles[roleName];
  }

  // Check if a role can access a page
  canAccessPage(roleName: string, pageRoute: string): boolean {
    const role = this.getRole(roleName);
    return role ? role.pages.includes(pageRoute) : false;
  }

  // Get all pages accessible by a role
  getAccessiblePages(roleName: string): string[] {
    const role = this.getRole(roleName);
    return role ? role.pages : [];
  }

  // Check if a user has a specific permission
  hasPermission(roleName: string, permission: string): boolean {
    const role = this.getRole(roleName);
    return role ? role.permissions.includes(permission) : false;
  }

  // Get global decorator configuration
  getGlobalDecorator(name: string): GlobalDecorator | undefined {
    return this.globalDecorators[name];
  }

  // Check if role meets decorator requirements
  meetsDecoratorRequirements(roleName: string, decoratorName: string): boolean {
    const decorator = this.getGlobalDecorator(decoratorName);
    return decorator ? decorator.requiredRoles.includes(roleName) : false;
  }

  // Get all available pages across all roles (for UI menus, etc.)
  getAllPages(): string[] {
    const allPages = new Set<string>();
    Object.values(this.roles).forEach(role => {
      role.pages.forEach(page => allPages.add(page));
    });
    return Array.from(allPages);
  }
}