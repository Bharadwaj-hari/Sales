import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Activity } from '../entity/activity.entity';
import { CreateActivityDto } from '../dto/create-activity.dto';
import { UserEntity } from '../../user/user.entity';

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(Activity)
    private readonly activityRepository: Repository<Activity>,

    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async create(createActivityDto: CreateActivityDto): Promise<Activity> {
    // Fetch user by id
    const user = await this.userRepository.findOne({
      where: { id: createActivityDto.activityUserId },
    });

    if (!user) {
      throw new NotFoundException(
        `User with id ${createActivityDto.activityUserId} not found`,
      );
    }

    // Map DTO -> entity
    const activity = this.activityRepository.create({
      activityName: createActivityDto.activityName,
      comment: createActivityDto.comment,
      relationId: createActivityDto.relationId,
      user, // ✅ attach relation
    });

    return this.activityRepository.save(activity);
  }

  async findAll(): Promise<Activity[]> {
    return this.activityRepository.find({
      order: { dateTime: 'DESC' },
    });
  }

  async findByRelationId(relationId: string): Promise<Activity[]> {
    return this.activityRepository.find({
      where: { relationId },
      order: { dateTime: 'DESC' },
    });
  }
}
