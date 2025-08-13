import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { LoginDto } from './dto/login-validate.dto';
import { AuthService } from './auth.service';
import { otpDto } from './dto/otp.dto';
import { Public } from 'metadata.decorator';
import { AuthGuard } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';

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

  }

  @Post('saml/callback')
  @UseGuards(AuthGuard('saml'))
  async callback(@Req() req, @Res() res) {
    const user = req.user;

    // Issue JWT or set session cookie
    const jwt = this.jwtService.sign({ sub: user.email, roles: user.roles });

    // Option 1: Send JWT to frontend via redirect
    res.redirect(`http://localhost:4200/sso/callback?token=${jwt}`);

    // Option 2: Set cookie
    // res.cookie('jwt', jwt).redirect('http://localhost:4200/');
  }



}
