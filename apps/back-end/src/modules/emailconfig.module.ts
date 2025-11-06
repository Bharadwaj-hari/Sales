// src/modules/email-configuration/email-config.module.ts
import { Module ,forwardRef} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailConfiguration } from '../modules/order/entity/emailconfiguration.entity';
import { UserEntity } from '../modules/user/user.entity';
import { Action } from '../modules/order/entity/action.entity';
import { EmailConfigService } from '../modules/order/services/emailconfig.service';
import { EmailConfigController } from '../modules/order/controllers/emailConfig.controller';
import { ActionsService } from './order/services/actions.service';
import { ActionsController } from './order/controllers/actions.controller';
import { ActionsModule } from './action.module';
import { Level } from './order/entity/level.entity';
import { TeamEmail } from './order/entity/team-email.entity';


@Module({
  imports: [TypeOrmModule.forFeature([EmailConfiguration, UserEntity,Action,Level,TeamEmail]), forwardRef(() => ActionsModule),],
  controllers: [EmailConfigController,ActionsController],
  providers: [EmailConfigService,ActionsService],
  exports: [EmailConfigService,ActionsService], // <-- important to make it injectable elsewhere
})
export class EmailConfigModule {}
