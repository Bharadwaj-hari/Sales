// email-config.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { EmailConfiguration } from '../entity/emailconfiguration.entity';
import { UserEntity } from '../../user/user.entity';
import { CreateEmailConfigDto } from '../dto/emailconfig.dto';

@Injectable()
export class EmailConfigService {
  constructor(
    @InjectRepository(EmailConfiguration)
    private emailConfigRepo: Repository<EmailConfiguration>,
    @InjectRepository(UserEntity)
    private userRepo: Repository<UserEntity>,
  ) {}

  async createOrUpdateConfig(dto: CreateEmailConfigDto) {
    const users = await this.userRepo.find({ where: { id: In(dto.userIds) } });
    let config = await this.emailConfigRepo.findOne({ where: { action: dto.action }, relations: ['users'] });

    if (config) {
      config.users = users;
    } else {
      config = this.emailConfigRepo.create({ action: dto.action, users });
    }

    return this.emailConfigRepo.save(config);
  }

  async getConfig(action: string) {
    return this.emailConfigRepo.findOne({ where: { action }, relations: ['users'] });
  }
}
