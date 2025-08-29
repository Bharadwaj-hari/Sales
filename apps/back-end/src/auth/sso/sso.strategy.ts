import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { OIDCStrategy } from 'passport-azure-ad';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AzureStrategy extends PassportStrategy(OIDCStrategy, 'azure') {
  private readonly logger = new Logger(AzureStrategy.name);

  constructor(private readonly configService: ConfigService) {
    super({
      identityMetadata: configService.get<string>('AZURE_METADATA_URL'),
      clientID: configService.get<string>('AZURE_CLIENT_ID'),
      responseType: 'code id_token',
      responseMode: 'query',
      redirectUrl: configService.get<string>('AZURE_REDIRECT_URL'),
      clientSecret: configService.get<string>('AZURE_CLIENT_SECRET'),
      scope: ['profile', 'email', 'openid'],
      passReqToCallback: false,
      allowHttpForRedirectUrl: true,
    });
  }

  async validate(
    iss: string,
    sub: string,
    profile: any,
    accessToken: string,
    refreshToken: string,
    done: Function,
  ) {
    this.logger.debug('Azure AD validate() called');
    this.logger.debug(`iss: ${iss}`);
    this.logger.debug(`sub: ${sub}`);
    this.logger.debug(`profile: ${JSON.stringify(profile, null, 2)}`);
    this.logger.debug(`accessToken: ${accessToken ? 'received' : 'none'}`);
    this.logger.debug(`refreshToken: ${refreshToken ? 'received' : 'none'}`);
    this.logger.debug(`RAW PROFILE: ${JSON.stringify(profile, null, 2)}`);


    const user = {
      provider: 'azure',
      id: profile?.oid,
      email: profile?._json?.preferred_username,
    };

    if (!user.email) {
      this.logger.error('No email found in profile -> check Azure AD claims mapping');
    }

    return done(null, user);
  }
}
