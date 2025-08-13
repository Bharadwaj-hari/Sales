import { Controller, Post, Body, Get, Put } from '@nestjs/common';

import { AccessService } from './access.service';
import { ModuleEntity } from './entity/module.entity';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateRoleDto } from './dto/create-role.dto';
import { updateRoleDto } from './dto/update-role.dto';
import { Public } from 'metadata.decorator';

@Public()
@Controller('access')
export class AccessController {
    constructor(private readonly AccessService: AccessService) { }

    @Get('')
    async getAllAccessInfo(){
        return this.AccessService.getAccessInfo()
    }
    @Get('/role')
    async getRole(){
        return {success:true,data:await this.AccessService.getRoles()}
    }
    
    @Post('/role/add')
    async addRole(@Body() role:CreateRoleDto[]){
        return {success:true,data:await this.AccessService.createRole(role)}
    }

    @Put('/role/update')
    async updateRole(@Body() updateRoleDto:updateRoleDto){
        return {success:true,data:await this.AccessService.updateRole(updateRoleDto)}
    }

    @Post('module')
    async createModuleBulk(@Body() modules: CreateModuleDto[]): Promise<ModuleEntity[]> {
      return this.AccessService.createModuleBulk(modules);
    }


}
