import { IsString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
 
export class AccessItemDto {
  @IsString()
  frontEndRoute: string;
 
  @IsArray()
  @IsString({ each: true })
  backEndRoute: string[];
}
 
export class RoleConfigDto {
  @IsString()
  role: string;
 
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AccessItemDto)
  access: AccessItemDto[];
}
 
export class AccessConfigDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleConfigDto)
  config: RoleConfigDto[];
}