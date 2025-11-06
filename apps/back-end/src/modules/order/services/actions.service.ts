import { Injectable } from '@nestjs/common';
import { EmailConfigService } from './emailconfig.service';
import { ACTIONS, ActionItem } from '../../../config/actions.config';

@Injectable()
export class ActionsService {
  constructor(private readonly emailConfigService: EmailConfigService) {}

  async getActions(): Promise<ActionItem[]> {
    const actionsWithLevels: ActionItem[] = [];

    for (const action of ACTIONS) {
      try {
        const config = await this.emailConfigService.getConfig(action.id);
        actionsWithLevels.push({
          id: config.action,
          name: action.name, // friendly name
          levels: config.levels, // already includes user emails
          teamEmails :config.teamEmails
        });
      } catch (err) {
        actionsWithLevels.push({
          id: action.id,
          name: action.name,
          levels: [],
        });
      }
    }

    return actionsWithLevels;
  }
}
