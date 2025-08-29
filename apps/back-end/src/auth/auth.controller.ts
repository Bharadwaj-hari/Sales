import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { LoginDto } from './dto/login-validate.dto';
import { AuthService } from './auth.service';
import { otpDto } from './dto/otp.dto';
import { Public } from 'metadata.decorator';
import { AuthGuard } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private readonly jwtService: JwtService
  ) { }

  @Post("login/otp")
  async loginWithOtp(@Body() LoginDto: LoginDto) {
    const { email, otp } = LoginDto;
    let result = await this.authService.loginWithOtp(email, otp)
    return { "success": true, ...result }
  }

  @Post('otp')
  async sendOtp(@Body() otpDto: otpDto) {
    const { email } = otpDto
    const status = await this.authService.sendOtpForLoginDistributor(email)
    return status
  }

  @Post('refresh')
  async refresh(@Body() refreshDto: { refresh_token: string }) {
    const { refresh_token } = refreshDto;
    return await this.authService.refreshToken(refresh_token)
  }

  @Get('saml/login')
  @UseGuards(AuthGuard('saml'))
  login() {
    // This will automatically redirect to Azure AD
  }

  
@Post('saml/callback')
@UseGuards(AuthGuard('saml'))
async callback(@Req() req, @Res() res: Response) {
  try {
    const user = req.user;

    if (!user || !user.email) {
      return res.redirect('http://localhost:4200/login?error=saml_failed');
    }

    // 🔹 Call AuthService to generate consistent JWTs
    const result = await this.authService.loginWithSSO(user);

    // Redirect to frontend with tokens
    res.redirect(
      `http://localhost:4200/sso/callback?` +
      `access_token=${encodeURIComponent(result.access_token)}&` +
      `refresh_token=${encodeURIComponent(result.refresh_token)}`
    );

  } catch (error) {
    console.error('SAML callback error:', error);
    res.redirect('http://localhost:4200/login?error=saml_error');
  }
}


  // Optional: Logout endpoint
  @Get('saml/logout')
  async logout(@Req() req, @Res() res: Response) {
    // You can implement SAML logout if needed
    res.redirect('http://localhost:4200/login');
  }
}