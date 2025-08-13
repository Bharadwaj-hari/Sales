import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { Role } from 'src/config/enum/role.enum';
 // Import the Role enum from the role entity

export class CreateRoleDto {
  @IsEnum(Role, { message: 'Role must be a valid role value' })
  @IsNotEmpty({ message: 'Role name is required' })
  @IsString({ message: 'Role name must be a string' })
  name: Role;
}