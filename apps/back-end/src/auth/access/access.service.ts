import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ModulePage } from './entity/module.page.entity';
import { Action } from './entity/actions.entity';
import { ModuleEntity } from './entity/module.entity';

import { CreateModulePageDto } from './dto/create-module.page.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { RoleEntity } from './entity/role.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { Role } from 'src/config/enum/role.enum';
import { updateRoleDto } from './dto/update-role.dto';
import { GlobalRolesService } from 'src/global.store.service';
import { UserEntity } from 'src/modules/user/user.entity';

@Injectable()
export class AccessService {
    constructor(
        @InjectRepository(ModuleEntity)
        private readonly moduleRepository: Repository<ModuleEntity>,
        @InjectRepository(ModulePage)
        private readonly modulePageRepository: Repository<ModulePage>,
        @InjectRepository(Action)
        private readonly actionRepository: Repository<Action>,
        @InjectRepository(UserEntity)
        private readonly userService: Repository<UserEntity>,
        @InjectRepository(RoleEntity)
        private readonly RoleEntityRepo: Repository<RoleEntity>
    ) { }


    async createRole(role: CreateRoleDto[]) {
        let c = []
        for (let r of role) {
            c.push(this.RoleEntityRepo.create(r))
        }
        return await this.RoleEntityRepo.save(c)

    }

    async getRoles() {
        return await this.RoleEntityRepo.find({})
    }

    async updateRole(updateRole: updateRoleDto) {
        let { moduleId, id, role } = updateRole

        const module = await this.moduleRepository.findOne({ where: { moduleId }, relations: ['role'] });
        if (!module) {
            throw new Error('Module not found');
        }

        // 2. Find the role by its ID
        const roleM = await this.RoleEntityRepo.findOne({ where: { id: id } });
        if (!roleM) {
            throw new Error('Role not found');
        }

        // 3. Add the new role to the module's roles array, ensuring no duplicates
        const updatedRoles = module.role.some((role) => role.id === roleM.id)
            ? module.role.map((role) => (role.id === roleM.id ? roleM : role))  // Replace the role if it exists
            : [...module.role, roleM];
        // 4. Save the updated module
        module.role = updatedRoles;

        return await this.moduleRepository.save(module);
    }


    async createModuleBulk(modules: CreateModuleDto[]): Promise<ModuleEntity[]> {
        const moduleEntities = [];

        for (const module of modules) {

            const newModule = new ModuleEntity();

            newModule.moduleName = module.moduleName;

            let role = await this.RoleEntityRepo.findByIds(module.roleId)

            newModule.role = role;
            // Create ModulePages and Actions for each module
            const modulePages = module.modulePages.map(modulePageData => {
                const modulePage = new ModulePage();
                modulePage.modulePage = modulePageData.modulePage;
                modulePage.modulePageUrl = modulePageData.modulePageUrl
                const actions = modulePageData.actions.map(actionData => {
                    const action = new Action();
                    action.action = actionData.action;
                    action.actionUrl = actionData.actionUrl;
                    action.roleIsActive = actionData.roleIsActive;

                    return action;
                });

                modulePage.action = actions;

                return modulePage;
            });

            newModule.modulePageConnection = modulePages
            moduleEntities.push(newModule);
        }
        let d = await this.moduleRepository.save(moduleEntities);

        // Save all modules with related module pages and actions
        return d
    }


    async createActionBulk(actions: Action[]): Promise<Action[]> {
        return await this.actionRepository.save(actions);
    }


    //todo add actions in node cache
    async getActionsAndPermissions(role: Role, path: string) {
        //  let actions=await this.RoleEntityRepo.find({where:{
        //   name:role
        //  },
        //  relations:['module','module.modulePageConnection.action']})
        let actions = GlobalRolesService.getRole(role)
        if (!actions) {
            return null
        }
        const filteredActions = actions.module.flatMap(m =>
            m.modulePageConnection
                .flatMap(connection =>
                    connection.action.filter(action => action.actionUrl === path)  // Filter by actionUrl (or path)
                )
        );
        //  map((module) =>{
        //     module.modulePageConnection.map((connection) =>
        //       connection.action.filter((action) => action.actionUrl === path), // Filter by actionUrl (or path)
        //     )}
        //   )
        // ;

        return filteredActions[0];

    }

    async getAccessInfo() {
        return this.moduleRepository.find({
            relations: ['modulePageConnection', 'modulePageConnection.action']
        })
    }
}
