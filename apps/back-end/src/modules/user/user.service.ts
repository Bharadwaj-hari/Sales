import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RoleEntity } from 'src/auth/access/entity/role.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserEntity } from './user.entity';
import { Role } from 'src/config/enum/role.enum';
import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';


@Injectable()
export class UserService {
  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,

    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,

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

    const roleEntity = await this.roleRepository.findOne({ where: { id: createUserDto.roleId as Role } });
    if (!roleEntity) {
      throw new Error(`Role '${createUserDto.roleId}' not found in database`);
    }

    user.role = roleEntity;

    return await this.userRepository.save(user);
  }


  // Get all users
  async findAll(): Promise<UserEntity[]> {
    return this.userRepository.find({ relations: ['role'] });
  }

  // Get a user by ID
  async findOne(roleName: string): Promise<UserEntity> {
    return this.userRepository.findOne({
      where: {
        role: {
          name: roleName as Role,
        },
      },
      relations: ['role'],
    });

  }

  // Update a user by ID
  async update(id: string, updateUserDto: UpdateUserDto): Promise<UserEntity> {
    const user = await this.userRepository.findOne({ where: { id }, relations: ['role'] });
    if (!user) {
      throw new Error('User not found');
    }

    user.firstName = updateUserDto.firstName ?? user.firstName;
    user.lastName = updateUserDto.lastName ?? user.lastName;
    user.email = updateUserDto.email ?? user.email;
    user.active = updateUserDto.active ?? user.active;
    user.modifiedBy = updateUserDto.modifiedBy ?? user.modifiedBy;

    if (updateUserDto.roleId) {
      // Fetch roles from external API to validate roleId
      const roleEntity = await this.roleRepository.findOne({ where: { id: updateUserDto.roleId } });
      if (!roleEntity) {
        throw new Error(`Role with ID '${updateUserDto.roleId}' not found in database`);
      }

      user.role = roleEntity;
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


  private async fetchAllRoles(): Promise<{ id: string; name: string }[]> {
    const roles = await this.roleRepository.find();
    return roles.map(role => ({ id: role.id, name: role.name }));
  }


  


}
