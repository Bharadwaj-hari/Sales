import { Module } from '@nestjs/common';
import { DocumentsController } from './util/documents/documents.controller';
import { PdfService } from './util/pdf/pdf.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { config } from 'src/config/config';
import { AuthModule } from './auth/auth.module';
import { MailModule } from './util/mail/mail.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/jwt/jwt-auth.guard';
import { RoleGuard } from './auth/access/role.guard';
import { userModule } from './modules/user/user.module';
import { FileUploadModule } from './util/file-upload/file-upload.module';
import { DocumentsModule } from './modules/order/documents.module';
import { PdiModule } from './modules/PDI/pdi.module';
import { RbacService } from './auth/access/rabc.service';
import { OrderModule } from './modules/order/order.module';
import { ActivityModule } from './modules/activity.module';
import { CustomersModule } from './modules/customer/customer.module';
import { RolesGuard } from './auth/role.guard';
import { ActionsModule } from '../src/modules/action.module';
import { EmailConfigModule } from './modules/emailconfig.module';
//import { Customer } from './modules/customer/entity/customer.entity';
import { PriceBreakupModule } from './modules/pricebreakup/pricebreakup.module';
import { MDCCDocumentModule } from './modules/mdcc/mdcc-document.module';

@Module({
  imports: [
    CustomersModule,
    userModule,
    OrderModule,
    AuthModule,
    MailModule,
    FileUploadModule,
    DocumentsModule,
    ActivityModule,
    PdiModule,
     ActivityModule,
     ActionsModule,
     EmailConfigModule,
     PriceBreakupModule,
     MDCCDocumentModule,
    // ConfigurationModule,
    // SeedModule,
    /* 
     //TBD - Whether to use Static content delivery
     ServeStaticModule.forRoot({
       rootPath: join(__dirname, '../..', 'front-end', 'dist'),
     }),
     */
    ConfigModule.forRoot({
      isGlobal: true,
      load: [config]
    }),
    TypeOrmModule.forRootAsync({
      imports: [
        ConfigModule,
        EventEmitterModule.forRoot()

      ],
      useFactory: async (configService: ConfigService) => ({
        type: "postgres", //change to mysql
        host: configService.get<string>("DATABASE_HOST") || 'localhost',
        port: configService.get<number>("DATABASE_PORT") || 5432,
        username: configService.get<string>("DATABASE_USER") || 'postgres',
        password: configService.get<string>("DATABASE_PASSWORD") || 'admin',
        database: configService.get<string>("DATABASE_NAME") || 'enerokart',
        entities: [__dirname + "/**/*.entity{.ts,.js}"],
        synchronize: true
      }),
      inject: [ConfigService],
    }),
 


  ],
  controllers: [AppController],
  providers: [
    AppService,
    RbacService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,  // Register the JWT Guard globally
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,  // Register the Role Guard globally
    },
  ],
})

export class AppModule {
  //   configure(consumer: MiddlewareConsumer) {
  //   consumer
  //     .apply(JwtMiddleware) // Apply the middleware
  //     .forRoutes('*'); // You can specify specific routes like forRoutes('users/*')
  // }
}