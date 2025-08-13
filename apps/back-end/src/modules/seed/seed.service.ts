import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoleEntity } from 'src/auth/access/entity/role.entity';
import { UserEntity } from '../user/user.entity';
import { Role } from 'src/config/enum/role.enum';
import * as bcrypt from 'bcrypt';
import { AccessService } from 'src/auth/access/access.service';
import { iif } from 'rxjs';


@Injectable()
export class SeedService implements OnApplicationBootstrap {
    private readonly logger = new Logger(SeedService.name);

    constructor(
        @InjectRepository(RoleEntity)
        private roleRepo: Repository<RoleEntity>,

        @InjectRepository(UserEntity)
        private userRepo: Repository<UserEntity>,
        private readonly accessService: AccessService
    ) { }

    async onApplicationBootstrap() {
        await this.seedRoles();
        await this.seedAdminUser();
        await this.seedInitialRoleBasedAccessControls()
    }

    private async seedRoles() {
        const rolesToInsert = [Role.Admin, Role.Sales, Role.Ops, Role.SuperUser];

        for (const roleName of rolesToInsert) {
            const exists = await this.roleRepo.findOne({ where: { name: roleName } });

            if (!exists) {
                const role = this.roleRepo.create({ name: roleName });
                await this.roleRepo.save(role);
                this.logger.log(`Inserted role: ${roleName}`);
            } else {
                this.logger.log(`Role already exists: ${roleName}`);
            }
        }
    }

    private async seedAdminUser() {
        const adminEmail = 'superadmin@yopmail.com';
        const existingAdmin = await this.userRepo.findOne({ where: { email: adminEmail } });

        if (existingAdmin) {
            this.logger.log('Admin user already exists.');
            return;
        }

        const adminRole = await this.roleRepo.findOne({ where: { name: Role.Admin } });
        if (!adminRole) {
            throw new Error('ADMIN role not found');
        }

        const admin = this.userRepo.create({
            email: 'superadmin@yopmail.com',
            firstName: 'Super',
            lastName: 'Admin',
            active: true,
            createdBy: 'system',
            modifiedBy: 'system',
            role: adminRole,
        });
        await this.userRepo.save(admin);
        this.logger.log('Admin user created.');
    }

    private async seedInitialRoleBasedAccessControls() {
        const adminRole = await this.roleRepo.findOne({ where: { name: Role.Admin } });
        const modules = [
            {
                moduleName: "Dashboard",
                roleId: [adminRole.id],
                modulePages: [
                    {
                        modulePage: "MainDashboard",
                        modulePageUrl: "/",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/dashboard-data", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "KanbanView",
                        modulePageUrl: "/KanbanBoard",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/kanban-data", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "CalenderView",
                        modulePageUrl: "/Calender",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/calender-data", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "FileUploadView",
                        modulePageUrl: "/FileUploadView",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/upload-data", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "TrackingView",
                        modulePageUrl: "/TrackingView",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/tracking-data", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "PopUpView",
                        modulePageUrl: "/PopUpView",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/popup-data", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "GanttView",
                        modulePageUrl: "/GanttView",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/gantt-data", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "CommonComponents",
                        modulePageUrl: "/CommonComponents",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/component-data", roleIsActive: true },
                        ],
                    },
                ],
            },
            {
                moduleName: "Users",
                roleId: [adminRole.id],
                modulePages: [
                    {
                        modulePage: "UserManagement",
                        modulePageUrl: "/Users",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/user/get-users", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/user/register-user", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/user/update-user", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/user/delete-user", roleIsActive: true },
                        ],
                    },
                ],
            },
            {
                moduleName: "Configuration",
                roleId: [adminRole.id],
                modulePages: [
                    {
                        modulePage: "RawMaterials",
                        modulePageUrl: "/RawMaterials",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/get-raw-materials", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/create-new-raw-material", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/update-raw-material", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "Products",
                        modulePageUrl: "/Products",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/get-products", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/create-new-product", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/update-product", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "Plants",
                        modulePageUrl: "/Plants",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/get-plants", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/create-new-plant", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/update-plant", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/create-line", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/update-line", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/update-line-status", roleIsActive: true },
                        ],
                    },
                    {
                        modulePage: "UnitConfiguration",
                        modulePageUrl: "/UnitConfiguration",
                        actions: [
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/get-parameters", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/create-parameter", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/create-parameter-unit", roleIsActive: true },
                            { action: ["VIEW,CREATE"], actionUrl: "/configuration/change-active-unit", roleIsActive: true },
                        ],
                    },
                ]
            }
        ]

        const accessInfo = await this.accessService.getAccessInfo()
        if (accessInfo.length === 0) {
            await this.accessService.createModuleBulk(modules);
            this.logger.log(' Role-based access controls seeded successfully.');
        } else {
            this.logger.log(' Role-based access controls already seeded.');
        }
    }
}


