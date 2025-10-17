// src/modules/email-configuration/actions.service.ts
import { Injectable } from '@nestjs/common';
import { ACTIONS, ActionItem } from '../../../config/actions.config';

@Injectable()
export class ActionsService {
  async getActions(): Promise<ActionItem[]> {
    return new Promise((resolve) => setTimeout(() => resolve(ACTIONS), 100));
  }
}
