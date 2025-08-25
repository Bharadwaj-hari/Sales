export const rbacConfig = {
  "roles": {
    "view": {
      "name": "view",
      "description": "Can view content",
      "permissions": ["content:read"],
      "pages": ["/dashboard", "/content/view"]
    },
    "edit": {
      "name": "edit",
      "description": "Can create and edit content",
      "permissions": ["content:read", "content:write"],
      "pages": ["/dashboard", "/content/view", "/content/edit"]
    },
    "approver": {
      "name": "approver",
      "description": "Can approve content",
      "permissions": ["content:read", "content:write", "content:approve"],
      "pages": ["/dashboard", "/content/view", "/content/edit", "/content/approve"]
    },
    "admin": {
      "name": "admin",
      "description": "Full access",
      "permissions": ["content:read", "content:write", "content:approve", "content:delete", "user:read", "user:write", "user:delete", "system:settings"],
      "pages": ["/dashboard", "/content/view", "/content/edit", "/content/approve", "/admin/users", "/admin/settings", "/system/config"]
    }
  },
  "globalDecorators": {
    "adminOnly": {
      "description": "Restricts access to admin users only",
      "requiredRoles": ["admin"]
    },
    "contentManagement": {
      "description": "Allows access to content management functionality",
      "requiredRoles": ["edit", "approver", "admin"]
    }
  }
}