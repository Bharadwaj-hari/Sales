import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString , IsDateString } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsOptional() 
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
   @IsDateString()   
  lastLoggedIn?: Date;

  @IsOptional()
  @IsString()
  createdBy: string;

  @IsOptional()
  @IsString()
  role: string;  // If you want to assign a role to the user
}
