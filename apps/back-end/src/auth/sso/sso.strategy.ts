import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-azure-ad-oauth2';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { UserService } from 'src/modules/user/user.service';

@Injectable()
export class AzureOAuthStrategy extends PassportStrategy(Strategy, 'azure-oauth') {
  constructor(private readonly configService: ConfigService,
  ) {
    super({
      clientID: configService.get<string>('AZURE_CLIENT_ID'),
      clientSecret: configService.get<string>('AZURE_CLIENT_SECRET'),
      callbackURL: configService.get<string>('AZURE_REDIRECT_URI'),
      tenant: configService.get<string>('AZURE_TENANT_ID'),
      authorizationURL: `https://login.microsoftonline.com/${configService.get<string>(
        'AZURE_TENANT_ID',
      )}/oauth2/v2.0/authorize`,
      tokenURL: `https://login.microsoftonline.com/${configService.get<string>(
        'AZURE_TENANT_ID',
      )}/oauth2/v2.0/token`,
       scope: ['openid', 'profile', 'email', 'offline_access'],
    });
  }

  async validate(accessToken: string, refreshToken: string, params: any, profile: any, done: Function) {
    try {
      // Decode ID token (contains email, name, oid, etc.)
      const idToken = params.id_token;
      
      
      const decoded: any = jwt.decode(accessToken);
      
      const user = {
        email: decoded.email,
        name: decoded.name,
        oid: decoded.oid,
      };


     
       
      return {user,success:true,access_token:accessToken,refresh_token:refreshToken}
    
    } catch (err) {
      return {err,success:true}
    }
  }
}
