import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoleEntity } from 'src/auth/access/entity/role.entity';
import { UserEntity } from '../user/user.entity';
import { SeedService } from './seed.service'; // adjust path if needed
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([RoleEntity, UserEntity]),
    AuthModule
  ],
  providers: [SeedService], 
})
export class SeedModule {}