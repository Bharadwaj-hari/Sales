import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { LoginDto } from './dto/login-validate.dto';
import { AuthService } from './auth.service';
import { otpDto } from './dto/otp.dto';
import { Public } from 'metadata.decorator';
import { AuthGuard } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { UserService } from 'src/modules/user/user.service';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import { plainToClass } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AccessConfigDto } from './access.dto';
import * as path from 'path';

@Public()
@Controller('auth')
export class AuthController {
  accessConfig: AccessConfigDto;
  private  jsonData;
   private rawData;
  constructor(

    private authService: AuthService,
    private readonly jwtService: JwtService,
     private readonly userService: UserService,
     private readonly configService: ConfigService,

  ) { const filePath = path.resolve(process.cwd(), 'role.config.json');
      this.rawData = fs.readFileSync(filePath, 'utf-8');
      this.jsonData = JSON.parse(this.rawData);
  
 
    // Validate JSON against DTO
    const validatedConfig = plainToClass(AccessConfigDto, { config: this.jsonData });
    const errors = validateSync(validatedConfig);
    if (errors.length > 0) {
      throw new Error(`Invalid access configuration: ${JSON.stringify(errors)}`);
    }
    this.accessConfig = validatedConfig;}

  // ---------------- OTP login ----------------
  @Post('login/otp')
  async loginWithOtp(@Body() LoginDto: LoginDto) {
    const { email, otp } = LoginDto;
    const result = await this.authService.loginWithOtp(email, otp);
    return { success: true, ...result };
  }

  @Post('otp')
  async sendOtp(@Body() otpDto: otpDto) {
    const { email } = otpDto;
    return await this.authService.sendOtp(email);
  }

  @Post('refresh')
  async refresh(@Body() refreshDto: { refresh_token: string }) {
    const { refresh_token } = refreshDto;
    return await this.authService.refreshToken(refresh_token);
  }

  // ---------------- OAuth login ----------------
  @Get('oauth/login')
  @UseGuards(AuthGuard('azure-oauth'))
  login() {
    // 🔹 This will redirect the user to Microsoft login
  }

  @Get('oauth/callback')
  @UseGuards(AuthGuard('azure-oauth'))
  async callback(@Req() req, @Res() res: Response) {
    try {
      let user = req.user;


      // if (!user || !user.email) {
      //   return res.redirect('http://localhost:4200/login?error=oauth_failed');
      // }

      // 🔹 Call AuthService to generate consistent JWTs

      console.log("controller",user);
      const result= {access_token:user.access_token,refresh_token:user.refresh_token};
       let data=await this.userService.findUserByEmail(user.user.email);
       console.log("db",data)
       if(data==null){
        return res.redirect(302,
         process.env.FRONT_END_URL + `?`+`user=${null}&`
           );

       }

      // Redirect to frontend with tokens

    let access=this.jsonData.filter((v)=>v.role==data.role)[0]


    
      const userData = encodeURIComponent(JSON.stringify({...data,access}));
      console.log('userData',userData);


      return res.redirect(302,
         process.env.FRONT_END_URL + `?`+`user=${userData}&` +
          `access_token=${encodeURIComponent(result.access_token)}&` +
          `refresh_token=${encodeURIComponent(result.refresh_token)}`,
      );

    } catch (error) {
      // console.error('OAuth callback error:', error);
      return res.redirect(process.env.FRONT_END_URL+'?error=oauth_failed');
    }
  }

  // ---------------- Optional logout ----------------
  @Get('oauth/logout')
  async logout(@Req() req, @Res() res: Response) {
    // You can implement Azure AD logout here if you want

    console.log(req);
    res.redirect(`https://login.microsoftonline.com/${this.configService.get<string>(
        'AZURE_TENANT_ID',
      )}/oauth2/v2.0/logout`);
  }

}