import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ActivityService } from '../services/acitivity.service';
import { CreateActivityDto } from '../dto/create-activity.dto';
import { JwtAuthGuard } from '../../../auth/jwt/jwt-auth.guard';
import { Public } from 'metadata.decorator';

@Public()
@Controller('activities')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  // 🔹 Create a new activity
  @Post()
  async create(@Body() createActivityDto: CreateActivityDto) {
    return this.activityService.create(createActivityDto);
  }

  // 🔹 Get all activities
  @Get()
  async findAll() {
    return this.activityService.findAll();
  }

  // 🔹 Get all activities for a relationId (orderId or subOrderId)
  @Get('relation/:relationId')
  async findByRelation(@Param('relationId') relationId: string) {
    return this.activityService.findByRelationId(relationId);
  }
}
