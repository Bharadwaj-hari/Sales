// create-email-config.dto.ts
import { IsString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class LevelDto {
  @IsString()
  name: string;

  @IsArray()
  users: string[];
}

export class CreateEmailConfigDto {
  @IsString()
  action: string; // action name like "Exception", "DO_CREATED"

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LevelDto)
  levels: LevelDto[];
}
