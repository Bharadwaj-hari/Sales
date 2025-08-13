import { IsEmail, IsEnum, IsNotEmpty, IsString, Length } from 'class-validator';
import { Role } from 'src/config/enum/role.enum';

export class RegisterDto {
    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsString()
    @IsNotEmpty()
    @Length(1, 32) // Adjust length as necessary
    name: string;

    @IsString()
    @IsNotEmpty()
    @Length(8, 32)
    password: string;

    @IsEnum(Role, { message: 'Role must be a valid role value' })
    @IsNotEmpty({ message: 'Role name is required' })
    @IsString({ message: 'Role name must be a string' })
    role: Role;

}