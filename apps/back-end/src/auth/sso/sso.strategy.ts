import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-saml';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class SamlStrategy extends PassportStrategy(Strategy, 'saml') {
  constructor(private readonly configService: ConfigService) {
    // 🔹 Grab values BEFORE calling super()
    const certPath = path.resolve(
      process.cwd(),
      configService.get<string>('SAML_CERT_PATH'),
    );
    const cert = fs.readFileSync(certPath, 'utf-8');

    super({
      // Azure AD SAML endpoints
      entryPoint: configService.get<string>('SAML_ENTRY_POINT'),
      issuer: configService.get<string>('SAML_ISSUER'),
      callbackUrl: configService.get<string>('SAML_CALLBACK_URL'),

      // Azure AD specific configuration
      acceptedClockSkewMs: 0,
      identifierFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
      authnRequestBinding: 'HTTP-POST',
      logoutUrl: `https://login.microsoftonline.com/${configService.get<string>(
        'AZURE_TENANT_ID',
      )}/saml2`,
      logoutCallbackUrl: configService.get<string>('SAML_LOGOUT_CALLBACK_URL'),

      // Security settings
      disableRequestedAuthnContext: true,
      wantAssertionsSigned: true,
      wantAuthnResponseSigned: true,

      // Metadata configuration
      validateInResponseTo: false,
      requestIdExpirationPeriodMs: 3600000,

      // 🔹 Certificate loaded here
      cert,
    });
  }

async validate(profile: Profile, done: (error: any, user?: any) => void) {
  try {
    const email = this.extractEmailFromProfile(profile);
    if (!email) {
      return done(new Error('No email found in SAML response'), false);
    }

    // Extract groups claim safely
    const rawGroups = (profile as Record<string, any>)['http://schemas.microsoft.com/ws/2008/06/identity/claims/groups'];

    let groups: string[] = [];
    if (Array.isArray(rawGroups)) {
      groups = rawGroups as string[];
    } else if (typeof rawGroups === 'string') {
      groups = [rawGroups];
    }

    // Map Azure AD groups → internal roles
    const roles = this.mapAzureRolesToAppRoles(groups);

    const user = { email, roles };

    return done(null, user);
  } catch (error) {
    console.error('SAML validation error:', error);
    return done(error, false);
  }
}


  private mapAzureRolesToAppRoles(azureRoles: string[]): string[] {
  const mapping: Record<string, string> = {
    'VSL_ADMIN': 'admin',
    'VSL_Approver': 'approver',
    'Sales': 'salesman',
    // add more mappings if needed
  };

  return azureRoles
    .map(r => mapping[r])
    .filter(Boolean); // remove undefined
}

  private extractEmailFromProfile(profile: Profile): string | null {
    const possibleEmailClaims = [
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/upn',
      'email',
      'Email',
      'mail',
      'userPrincipalName',
      'upn',
      'nameID',
    ];

    for (const claim of possibleEmailClaims) {
      const value = (profile as Record<string, unknown>)[claim];
      if (typeof value === 'string') {
        return value;
      }
    }

    return null;
  }
}
