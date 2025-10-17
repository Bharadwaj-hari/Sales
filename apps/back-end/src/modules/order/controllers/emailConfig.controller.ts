// email-config.controller.ts
import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { EmailConfigService } from '../services/emailconfig.service';
import { CreateEmailConfigDto } from '../dto/emailconfig.dto';
import { Public } from 'metadata.decorator';

@Public()
@Controller('email-config')
export class EmailConfigController {
  constructor(private readonly emailConfigService: EmailConfigService) {}

  @Post()
  async createOrUpdate(@Body() dto: CreateEmailConfigDto) {
    return this.emailConfigService.createOrUpdateConfig(dto);
  }

  @Get(':action')
  async getConfig(@Param('action') action: string) {
    return this.emailConfigService.getConfig(action);
  }
}
