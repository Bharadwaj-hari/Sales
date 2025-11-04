// emailconfig.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { EmailConfiguration } from '../entity/emailconfiguration.entity';
import { Level } from '../entity/level.entity';
import { UserEntity } from '../../user/user.entity';
import { CreateEmailConfigDto } from '../dto/emailconfig.dto';

@Injectable()
export class EmailConfigService {
  constructor(
    @InjectRepository(EmailConfiguration)
    private readonly emailConfigRepo: Repository<EmailConfiguration>,

    @InjectRepository(Level)
    private readonly levelRepo: Repository<Level>,

    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  // ✅ Create or Update Config
async createOrUpdateConfig(dto: CreateEmailConfigDto) {
  let config = await this.emailConfigRepo.findOne({
    where: { action: dto.action },
    relations: ['levels', 'levels.users'],
  });

  if (!config) {
    config = this.emailConfigRepo.create({ action: dto.action });
    config = await this.emailConfigRepo.save(config); // save parent first
  }

  // Remove old levels first (if any)
  if (config.levels?.length) {
    await this.levelRepo.remove(config.levels);
  }

  // Create new levels
  const newLevels = await Promise.all(
    dto.levels.map(async (levelDto) => {
      const users = levelDto.users?.length
        ? await this.userRepo.find({ where: { id: In(levelDto.users) } })
        : [];

      return this.levelRepo.create({
        name: levelDto.name,
        users,
        emailConfiguration: config,
      });
    }),
  );

  // Save all new levels
  await this.levelRepo.save(newLevels);

  // Reload config with levels
  return this.emailConfigRepo.findOne({
    where: { id: config.id },
    relations: ['levels', 'levels.users'],
  });
}


  // ✅ Get config by action
 // emailconfig.service.ts
async getConfig(action: string) {
  const config = await this.emailConfigRepo.findOne({
    where: { action },
    relations: ['levels', 'levels.users'],
  });

  if (!config) {
    throw new NotFoundException(`Email configuration not found for action: ${action}`);
  }

  // Map levels to include only user emails
  const levelsWithEmails = config.levels.map(level => ({
    id: level.id,
    name: level.name,
    users: level.users.map(user => ({
      id: user.id,
      email: user.email, // Only include email
    })),
  }));

  return {
    id: config.id,
    action: config.action,
    levels: levelsWithEmails,
  };
}


   async findByAction(action: string) {
    return this.emailConfigRepo.findOne({
      where: { action },
      relations: ['levels', 'levels.users'],
    });
  }

    async findAll(): Promise<EmailConfiguration[]> {
    return this.emailConfigRepo.find({
      relations: ['levels', 'levels.users'],
    });
  }
}
