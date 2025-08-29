import { Injectable } from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

import { OtpService } from './otp/otp.service';



@Injectable()
export class AuthService {

  constructor(
    private otpService: OtpService,
    private jwtService: JwtService
  ) {

  }


  async loginWithSSO(user: any) {
  if (!user || !user.email) {
    return { success: false, message: 'Invalid SSO user' };
  }

  const payload = {
    email: user.email,
    sub: user.id || user.email, // fallback to email if no DB id
    roles: user.roles || [],    // 🔹 array of roles
  };

  return {
    user,
    access_token: this.jwtService.sign(payload, { expiresIn: process.env.EXPIRE_TIME }),
    refresh_token: this.jwtService.sign(payload, { expiresIn: process.env.REFRESH_TOKEN_EXPIRE })
  };
}


  async validateUserOTP(email: string, otp: number): Promise<any> {
    const user = await this.otpService.validate(email, otp)

    if (user) {

      return user;
    }
    return null;
  }

 async loginWithOtp(email: string, otp: number) {
  const user = await this.validateUserOTP(email, otp);

  if (!user) {
    return { success: false, message: "Error Logging in. Please check the credentials or get in touch with the administrator" }
  }

  const payload = { 
    email: user.email, 
    sub: user.id, 
    roles: [user.role] // 🔹 wrap in array
  };

  return {
    user,
    access_token: this.jwtService.sign(payload, { expiresIn: process.env.EXPIRE_TIME }),
    refresh_token: this.jwtService.sign(payload, { expiresIn: process.env.REFRESH_TOKEN_EXPIRE })
  };
}




  async sendOtpForLoginDistributor(email: string) {

    return this.otpService.sendOtp(email)
  }


  validateRefreshToken(token: string) {
    try {
      return this.jwtService.verify(token);
    } catch (e) {
      return null;
    }
  }


 async refreshToken(refresh_token: string) {
  const userPayload = this.validateRefreshToken(refresh_token);
  if (!userPayload) {
    return { message: 'Invalid refresh token' };
  }

  delete userPayload?.exp;
  delete userPayload?.iat;

  const access_token = this.jwtService.sign(userPayload, { expiresIn: process.env.EXPIRE_TIME });
  const refresh_token_generated = this.jwtService.sign(userPayload, { expiresIn: process.env.REFRESH_TOKEN_EXPIRE });

  return { access_token, refresh_token: refresh_token_generated };
}




}