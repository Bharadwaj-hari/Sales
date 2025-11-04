import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Template } from 'src/config/enum/template.enum';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly mailerService: MailerService) {}

  async sendMail({
    to,
    cc = [],
    subject,
    template,
    dynamicData,
    text,
    attachments = [], 
  }: {
    to: string;
    cc?: string[];
    subject: string;
    template?: Template | string;
    dynamicData?: Record<string, any>;
    text?: string;
      attachments?: any[]; 
  }): Promise<void> {
    this.logger.debug('📧 Starting sendMail');
    this.logger.debug(`➡️ to: ${to}`);
    this.logger.debug(`➡️ subject: ${subject}`);
    this.logger.debug(`➡️ template: ${template}`);
    this.logger.debug(`➡️ text: ${text}`);

    // ✅ Fallback to plain text when no template
    const mailOptions: any = { to, cc, subject };
if (template) {
  this.logger.debug(`✅ Sending Handlebars template email`);
  mailOptions.template = template;
  mailOptions.context = {
    ...dynamicData,
    subject, // ✅ add this line
  };
}
 else {
      this.logger.debug(`⚠️ No template provided, sending plain text email`);
      mailOptions.text = text || 'No content provided';
      mailOptions.html = `<pre>${text || 'No content provided'}</pre>`; // optional HTML fallback
      // ⬇️ Add this to bypass the handlebars adapter safely
      mailOptions.context = {}; 
    }

    if (attachments && attachments.length > 0) {
      mailOptions.attachments = attachments;
   //   this.logger.debug(`📎 Added ${attachments.length} attachment(s)`);
    }

  //  this.logger.debug(`📦 Final mailOptions: ${JSON.stringify(mailOptions, null, 2)}`);

    try {
      await this.mailerService.sendMail(mailOptions);
      this.logger.log(`✅ Email sent successfully to ${to}`);
    } catch (error) {
      this.logger.error(
        `${subject} - Email failed to send to ${to} - Error: ${error.message}`,
      );
    }
  }
}
