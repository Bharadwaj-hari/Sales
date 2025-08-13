import { IsEmail, IsNotEmpty, IsNumber, IsString, Length } from 'class-validator';

export class otpDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

}
