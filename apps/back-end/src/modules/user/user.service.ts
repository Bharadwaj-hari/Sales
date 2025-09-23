import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserEntity } from './user.entity';
import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RbacService } from 'src/auth/access/rabc.service';


@Injectable()
export class UserService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly roleService:RbacService,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,


  ) { }

  // Create a new user
  async create(createUserDto: CreateUserDto): Promise<UserEntity> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new Error('Email already in use');
    }

    const user = new UserEntity();
    user.email = createUserDto.email;
    user.firstName = createUserDto.firstName;
    user.lastName = createUserDto.lastName;
    user.active = createUserDto.active ?? true;
    user.lastLoggedIn = createUserDto.lastLoggedIn;
    user.createdBy = createUserDto.createdBy;

      if (createUserDto.role) {
    user.role = createUserDto.role;
  }

    // const roleEntity = await this.roleRepository.findOne({ where: { id: createUserDto.roleId as Role } });
    // if (!roleEntity) {
    //   throw new Error(`Role '${createUserDto.roleId}' not found in database`);
    // }

    // user.role = roleEntity;

    return await this.userRepository.save(user);
  }

  async findUserByEmail(email: string): Promise<UserEntity> {
    if(!email){
      return null;
    }
    return await this.userRepository.findOne({ where: { email } });
  }


  // Get all users
  async findAll(): Promise<UserEntity[]> {
    return this.userRepository.find();
  }

  // Get a user by ID
  async findOne(role: string): Promise<UserEntity> {
    return this.userRepository.findOne({
      where: {
        role:role
      },
    });

  }

  // Update a user by ID
  async update(id: string, updateUserDto: UpdateUserDto): Promise<UserEntity> {
  const user = await this.userRepository.findOne({ where: { id } });
  if (!user) {
    throw new NotFoundException('User not found');
  }

  // 🛑 Prevent duplicate emails
  if (updateUserDto.email && updateUserDto.email !== user.email) {
    const existing = await this.userRepository.findOne({
      where: { email: updateUserDto.email },
    });
    if (existing) {
      throw new Error('Email already in use');
    }
    user.email = updateUserDto.email;
  }

  user.firstName = updateUserDto.firstName ?? user.firstName;
  user.lastName = updateUserDto.lastName ?? user.lastName;
  user.active = updateUserDto.active ?? user.active;
  user.modifiedBy = updateUserDto.modifiedBy ?? user.modifiedBy;

  if (updateUserDto.role) {
    user.role = updateUserDto.role;
  }

  return await this.userRepository.save(user);
}


  // Delete a user by ID
  async remove(id: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      // This ensures NestJS sends a proper 404 response instead of crashing
      throw new NotFoundException('User not found');
    }

    await this.userRepository.remove(user);
    return { message: 'User deleted successfully' };
  }


  private async fetchAllRoles() {
    const roles =  this.roleService.getAllRoles();
    return roles;
  }


  


}
