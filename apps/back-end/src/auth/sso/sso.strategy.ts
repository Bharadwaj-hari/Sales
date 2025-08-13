import { PassportStrategy } from '@nestjs/passport';
import { Strategy, SamlConfig } from 'passport-saml';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
@Injectable()
export class SamlStrategy extends PassportStrategy(Strategy, 'saml') {
    constructor(private readonly configService: ConfigService) {
            // console.log( configService.get<string>('SAML_CERT_PATH'))
            console.log(process.env.SAML_CERT_PATH)
        const certPath = process.env.SAML_CERT_PATH;
        const cert = fs.readFileSync(certPath, 'utf-8');
        super({
            entryPoint: process.env.SAML_ENTRY_POINT,
            issuer: process.env.SAML_ISSUER,
            callbackUrl: process.env.SAML_CALLBACK_URL,
            cert
        } as SamlConfig);
    }

    async validate(profile: any, done: Function) {
        const user = {
            email: profile.email,
            name: profile.displayName,
            roles: profile.Roles || [],
        };
        done(null, user);
    }
}
