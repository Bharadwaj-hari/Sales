// email-sent.listener.ts
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { events } from 'src/config/enum/events.enum';
import { sendOtp } from './dto/send-otp.dto';
import { MailService } from './mail.service';
import { Template } from 'src/config/enum/template.enum';

@Injectable()
export class EmailListener {
  constructor(
    private readonly mailService: MailService,
  ) { }

  @OnEvent(events.loginDistributorOtp)
  handleDistributorOtp(user: sendOtp) {
    
    this.mailService.sendMail({
      to: user.to,
      subject: 'Portal login ',
      template: Template.sendOtp,
      dynamicData: {
        otp: user.otp
      }
    })


  }


  @OnEvent(events.confirmOrderForOps)
  handleOrderDetailsForOps({ to,dynamicData }) {
    // const dynamicData = {
    //   orderId
    // }

    this.mailService.sendMail({
      to: to,
      subject: 'We Received  New Order',
      template: Template.confirmOrderForOpsTemplate,
      dynamicData: dynamicData
    })


  }

  @OnEvent(events.confirmOrderDistributor)
  handleOrderDetailsForDistributor({ to, dynamicData }) {
    this.mailService.sendMail({
      to: to,
      subject: 'We Received Your Order '+dynamicData.OrderID,
      template: Template.confirmOrderDistributorTemplate,
      dynamicData: dynamicData
    })


  }
}
