// In your module file
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PdiService } from '../PDI/pdi.service';
import { PdiController } from '../PDI/pdi.controller';
import { OrderSplit } from '../order/entity/sub.order.entity';
import { MailService } from 'src/util/mail/mail.service';

@Module({
  imports: [TypeOrmModule.forFeature([OrderSplit])],
  controllers: [PdiController],
  providers: [PdiService, MailService], // Removed UserService
  exports: [PdiService]
})
export class PdiModule {}