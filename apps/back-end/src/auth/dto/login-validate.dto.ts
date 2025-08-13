import { IsEmail, IsNotEmpty, IsNumber, IsString, Length, ValidateIf, IsOptional } from 'class-validator';

export class LoginDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ValidateIf(o => !o.password) 
  @IsNumber()
  @IsNotEmpty()
  otp?: number;

  @ValidateIf(o => !o.otp) 
  @IsString()
  @IsNotEmpty()
  @Length(8, 32) 
  password?: string;
}
