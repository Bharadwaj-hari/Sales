// mailer.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Template } from 'src/config/enum/template.enum';

export type MailRequest = {
  to: string,
  cc: string[],
  subject: string,
  template: Template,
  dynamicData: any
}
@Injectable()
export class MailService {
  constructor(private mailerService: MailerService) { }
  private readonly logger = new Logger(MailService.name);


  async sendMail(request: Partial<MailRequest>) {
    const { to, cc, subject, template, dynamicData } = request;

    try {
      await this.mailerService.sendMail({
        to: to,
        cc,
        subject,
        template,
        context: {
          ...dynamicData,
        }
      });
    this.logger.log(`${subject} - Email sent successfully ${to}`);
    } catch (ex) {
      this.logger.error(`${subject} - Email sent failed ${to} - Error: ${ex.message}`);
    }
  }


}
