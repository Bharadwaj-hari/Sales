import { HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
 
import { JwtService } from '@nestjs/jwt';
 
import { OtpService } from './otp/otp.service';
 
 
 
import { Role } from 'src/config/enum/role.enum';
 
 
 
 
@Injectable()
export class AuthService {
 
  constructor(
    private otpService: OtpService,
 
    private jwtService: JwtService,
 
 
  ) {
 
  }
 
 
  async validateUserOTP(email: string, otp: number)  {
   
   
      const user = await this.otpService.validateUser(email, otp) ;
     
      if (user) return user;
   
 
    return null;
  }
 
 
  async loginWithOtp(email: string, otp: number) {
    const user = await this.validateUserOTP(email, otp);
 
    if (!user) {
      return { success: false, message: "Invalid credentials" };
    }
 
    // Default role if none exists
   
    const userRole =  user.role || 'basic-user';
   
    const payload = {
      sub: user.id.toString(),
      email: user.email,
      role: userRole,
      userType: user.role,
      userId: user.id,
    };
 
    // console.log('JWT Payload:', payload);
 
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: process.env.JWT_EXPIRES_IN || '5m'
    });
 
    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    });
 
    return {
      success: true,
      user: user,
      access_token: accessToken,
      refresh_token: refreshToken
    };
  }
 
 
  // async loginWithPassword(loginDto: LoginDto) {
  //   const user = await this.passwordService.validateUser(loginDto)
  //   if (user) {
  //     const payload = { email: user.ops.email, sub: user.ops.id, role: user.ops.role.name };
 
  //     return {
  //       user: user.ops,
  //       access_token: this.jwtService.sign(payload, { expiresIn: process.env.EXPIRE_TIME }),
  //       refresh_token: this.jwtService.sign(payload, { expiresIn: process.env.REFRESH_TOKEN_EXPIRE })
  //     };
 
 
  //   } else {
  //     return false
  //   }
 
  // }
 
  async sendOtp(email: string) {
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
    // Validate the refresh token
    const userPayload = this.validateRefreshToken(refresh_token);
    if (!userPayload) {
      return { message: 'Invalid refresh token' };
    }
 
    delete userPayload?.exp
    delete userPayload?.iat
 
    let access_token = this.jwtService.sign(userPayload, { expiresIn: process.env.EXPIRE_TIME })
    let refresh_token_generated = this.jwtService.sign(userPayload, { expiresIn: process.env.REFRESH_TOKEN_EXPIRE })
 
    return { access_token, refresh_token: refresh_token_generated }
  }
 
 
 
}