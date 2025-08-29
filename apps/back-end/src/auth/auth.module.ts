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
import { RbacService } from './access/rabc.service';
import {AzureStrategy} from './sso/sso.strategy';

@Module({
  imports: [
    PassportModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET_KEY'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN') || '1h',
        },
      }),
    }),
    TypeOrmModule.forFeature([OtpEntity, UserEntity]),
  ],
  providers: [
    AuthService,
    JwtStrategy,
    UserService,
    AzureStrategy,
    OtpService,
    RbacService,
    MailService,
  ],
  exports: [AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
