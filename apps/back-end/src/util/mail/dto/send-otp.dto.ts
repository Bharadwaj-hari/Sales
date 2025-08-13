import { IsEmail, IsNumber } from "class-validator";

export class sendOtp {
    @IsEmail()
    to: string;


    @IsNumber()
    otp: string;
}