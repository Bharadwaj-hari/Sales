// create-email-config.dto.ts
import { IsString, IsArray } from 'class-validator';

export class CreateEmailConfigDto {
  @IsString()
  action: string;

  @IsArray()
  userIds: string[];
}
