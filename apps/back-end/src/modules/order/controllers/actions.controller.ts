// src/modules/email-configuration/actions.controller.ts
import { Controller, Get, Post, Patch, Delete, Param, Body, ParseIntPipe } from '@nestjs/common';
import { ActionsService } from './../services/actions.service';
//import { ActionItem } from '../../../config/actions.config';
import { Public } from 'metadata.decorator';

@Public()
@Controller('actions')
export class ActionsController {
  constructor(private readonly actionsService: ActionsService) {}

  @Get()
  async getAllActions(){
    return this.actionsService.getActions();
  }

}
