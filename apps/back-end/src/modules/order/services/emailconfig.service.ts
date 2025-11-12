// emailconfig.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { EmailConfiguration } from '../entity/emailconfiguration.entity';
import { Level } from '../entity/level.entity';
import { UserEntity } from '../../user/user.entity';
import { CreateEmailConfigDto } from '../dto/emailconfig.dto';
import { TeamEmail } from '../entity/team-email.entity';

@Injectable()
export class EmailConfigService {
  constructor(
    @InjectRepository(EmailConfiguration)
    private readonly emailConfigRepo: Repository<EmailConfiguration>,

    @InjectRepository(Level)
    private readonly levelRepo: Repository<Level>,

    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,

     @InjectRepository(TeamEmail)
    private readonly teamEmailRepo: Repository<TeamEmail>,
  ) {}

async createOrUpdateConfig(dto: CreateEmailConfigDto) {
  let config = await this.emailConfigRepo.findOne({
    where: { action: dto.action },
    relations: ['levels', 'levels.users', 'teamEmails'],
  });

  if (!config) {
    config = this.emailConfigRepo.create({ action: dto.action });
    config = await this.emailConfigRepo.save(config);
  }

  // Remove old levels and teams
  if (config.levels?.length) await this.levelRepo.remove(config.levels);
  if (config.teamEmails?.length) await this.teamEmailRepo.remove(config.teamEmails);

  // Handle Levels (for regular actions)
  if (dto.levels && dto.levels.length > 0) {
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
    await this.levelRepo.save(newLevels);
  }

  // Handle Teams (for Order Creation)
  if (dto.teams && dto.teams.length > 0) {
    const newTeams = dto.teams.map((t) =>
      this.teamEmailRepo.create({
        teamName: t.name,
        emails: t.users.map((u) => u.email),
        emailConfiguration: config,
      }),
    );
    await this.teamEmailRepo.save(newTeams);
  }

  return this.emailConfigRepo.findOne({
    where: { id: config.id },
    relations: ['levels', 'levels.users', 'teamEmails'],
  });
}

 async getConfig(action: string) {
  const config = await this.emailConfigRepo.findOne({
    where: { action },
    relations: ['levels', 'levels.users', 'teamEmails'],
  });

  if (!config) throw new NotFoundException(`No config found for ${action}`);

  // ✅ Conditional branching:
  if (action === 'Order Creation') {
    // Only teams should exist for Order Creation
    return {
      id: config.id,
      action: config.action,
      levels: [], // no levels
      teamEmails: config.teamEmails?.map((t) => ({
        id: t.id,
        teamName: t.teamName,
        emails: t.emails,
      })) || [],
    };
  } else {
    // For all other actions, only levels should exist
    return {
      id: config.id,
      action: config.action,
      levels: config.levels?.map((l) => ({
        id: l.id,
        name: l.name,
        users: l.users.map((u) => ({
          id: u.id,
          email: u.email,
        })),
      })) || [],
      teamEmails: [], // no teams
    };
  }
}

async getEmailsForAction(action: string): Promise<Array<{ email: string; teamName: string } | string>> {
    const config = await this.emailConfigRepo.findOne({
      where: { action },
      relations: ['levels', 'levels.users', 'teamEmails'],
    });

    if (!config) return [];

    if (action === 'Order Creation') {
      // Return array of { email, teamName } objects
      const teamEmails = config.teamEmails?.flatMap((team) =>
        team.emails.map((email) => ({
          email,
          teamName: team.teamName,
        })),
      ) || [];
      return teamEmails;
    } else {
      // For other actions, return deduplicated list of emails
      const levelEmails = config.levels?.flatMap((l) => l.users.map((u) => u.email)) || [];
      const teamEmails = config.teamEmails?.flatMap((t) => t.emails) || [];
      return [...new Set([...levelEmails, ...teamEmails])];
    }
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
