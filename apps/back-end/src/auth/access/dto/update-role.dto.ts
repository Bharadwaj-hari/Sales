import { IsInt, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Role } from 'src/config/enum/role.enum';
 // Assuming Role enum is in a file called `role.enum.ts`

export class updateRoleDto {
  @IsString()
  @IsNotEmpty()
  moduleId: string;

  @IsString()
  @IsNotEmpty()
  id: string;

  @IsEnum(Role)
  @IsOptional()
  role: Role;
}
