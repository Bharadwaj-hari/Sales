// mailer.module.ts
import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';
import { EmailListener } from './mail.listener';
import { join } from 'path';

@Module({
  imports: [
    MailerModule.forRootAsync({
      useFactory: async (configService: ConfigService) => ({
        transport: {
          host: configService.get<string>('SMTP_HOST'),
          port: configService.get<number>('SMTP_PORT'),
          secure:false,
          auth: {
            user: configService.get<string>('SMTP_USER'),
            pass: configService.get<string>('SMTP_PASS'),
          },
        },
        defaults: {
          from: `"No Reply" <${configService.get<string>('SMTP_FROM')}>`,
        },
       template: {
  dir: join(process.cwd(), 'src', 'util', 'mail', 'templates'), // points to your src folder
  adapter: new HandlebarsAdapter(),
  options: { strict: true },

        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [MailService,EmailListener],
  exports: [MailService],
})
export class MailModule {}
