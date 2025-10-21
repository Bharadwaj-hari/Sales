// src/modules/email-configuration/actions.module.ts
import { Module , forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActionsController } from '../modules/order/controllers/actions.controller';
import { ActionsService } from '../modules/order/services/actions.service'; // import from same folder
import { EmailConfigModule } from '../modules/emailconfig.module';
import { Action } from '../modules/order/entity/action.entity';


@Module({
  imports: [
    TypeOrmModule.forFeature([Action]),
    forwardRef(() => EmailConfigModule), // ✅ wrap to break circular dependency
  ],
  controllers: [ActionsController],
  providers: [ActionsService],
  exports: [ActionsService],
})
export class ActionsModule {}
