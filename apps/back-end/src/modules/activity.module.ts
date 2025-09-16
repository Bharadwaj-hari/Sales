import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activity } from '../modules/order/entity/activity.entity';
import { ActivityService } from '../modules/order/services/acitivity.service';
import { ActivityController } from '../modules/order/controllers/activity.controller';
import { UserEntity } from '../modules/user/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Activity, UserEntity])],
  providers: [ActivityService],
  controllers: [ActivityController],
  exports: [ActivityService],
})
export class ActivityModule {}
