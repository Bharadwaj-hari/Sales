import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsString()
  lastLoggedIn?: Date;

  @IsOptional()
  @IsString()
  createdBy: string;

  @IsOptional()
  @IsString()
  roleId: string;  // If you want to assign a role to the user
}
