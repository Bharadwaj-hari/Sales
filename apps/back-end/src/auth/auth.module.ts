import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { ConfigModule, ConfigService } from '@nestjs/config';

import { OtpService } from './otp/otp.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OtpEntity } from './otp/otp.entity';
import { AuthController } from './auth.controller';

import { MailService } from 'src/util/mail/mail.service';
import { JwtStrategy } from './jwt/jwt.strategy';
import { UserService } from 'src/modules/user/user.service';
import { UserEntity } from 'src/modules/user/user.entity';

import { ModulePage } from './access/entity/module.page.entity';
import { Action } from './access/entity/actions.entity';
import { AccessService } from './access/access.service';
import { AccessController } from './access/access.controller';
import { ModuleEntity } from './access/entity/module.entity';
// import { RoleGuard } from './access/role.guard';
import { RoleEntity } from './access/entity/role.entity';
import { GlobalRolesService } from 'src/global.store.service';
import { SamlStrategy } from './sso/sso.strategy';
import { RbacService } from './access/rabc.service';


@Module({
  imports: [
    PassportModule,
    ConfigModule,
    JwtModule.registerAsync({

      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET_KEY')

      }),
    }),

    TypeOrmModule.forFeature(
      [
        OtpEntity,
        UserEntity, UserEntity,
        ModulePage, Action, ModuleEntity, RoleEntity
      ])
  ],

  providers: [
    AuthService,
    JwtStrategy, ConfigService,
    UserService, OtpService,
    AccessService,
    GlobalRolesService,
    SamlStrategy,
    RbacService
    // RoleGuard
  ],
  exports: [AuthService, AccessService],

  controllers: [AuthController, AccessController]
})
export class AuthModule { }
