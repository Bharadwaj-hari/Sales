// create-email-config.dto.ts
import { IsString, IsArray, ValidateNested,IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class UserEmailDto {
  @IsString()
  email: string;
}

export class TeamDto {
  @IsString()
  name: string; // team name like "SCM"
  
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UserEmailDto)
  users: UserEmailDto[];
}

export class LevelDto {
  @IsString()
  name: string; // existing levels
  @IsArray()
  users: string[];
}

export class CreateEmailConfigDto {
  @IsString()
  action: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LevelDto)
  levels?: LevelDto[];

  // ✅ Add teams for actions like "Order Creation"
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TeamDto)
  teams?: TeamDto[];
}
