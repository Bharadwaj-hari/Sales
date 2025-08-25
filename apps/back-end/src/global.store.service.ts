// import { Injectable, OnModuleInit } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { RoleEntity } from './auth/access/entity/role.entity';
// // Replace with your Role entity path

// @Injectable()
// export class GlobalRolesService implements OnModuleInit {
//   private static roles: Record<string, any> = {}; // Static variable to store roles

//   constructor(
//     @InjectRepository(RoleEntity)
//     private roleRepo: Repository<RoleEntity>,
//   ) { }

//   async onModuleInit() {
//     // Load the roles on application start
//     await this.loadRoles();
//   }

//   // Fetch roles from the database
//   private async loadRoles() {
//     const roles = await this.roleRepo.find({ relations: ['module', 'module.modulePageConnection.action'] });


//     roles.forEach(role => {
//       GlobalRolesService.roles[role.name] = role;
//     });

//     // Log the roles (optional)

//   }


//   static getRoles() {
//     return GlobalRolesService.roles;
//   }


//   static getRole(roleName: string) {
//     return GlobalRolesService.roles[roleName] || null;
//   }
// }
