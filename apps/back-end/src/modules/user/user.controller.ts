import { Controller, Get, Post, Body, Param, Put, Delete, NotFoundException } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Public } from 'metadata.decorator';

@Public()
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) { }

  @Public()
  @Post('/register')
  async create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }




  @Get()
  async findAll() {
    return this.userService.findAll();
  }


  @Public()
@Post('/check-email')
async checkEmail(@Body('email') email: string) {
  const user = await this.userService.findByEmail(email);
  if (!user) {
    throw new NotFoundException('User not found');
  }
  return { success: true, user };
}





  /* In user.controller.ts
@Public()
@Get('/seed-roles')
async seedRoles() {
  return this.userService.seedRoles();
}*/



  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Public()
  @Put(':id')
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  @Public()
  @Delete(':id')
  async remove(@Param('id') id: string) {

    return this.userService.remove(id);
  }



}
