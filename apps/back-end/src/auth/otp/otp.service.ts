import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OtpEntity } from './otp.entity';
import { ConfigService } from '@nestjs/config';
import { generateRandomNumbers } from 'src/util/util';

import { EventEmitter2 } from '@nestjs/event-emitter';
import { events } from 'src/config/enum/events.enum';
import { UserEntity } from 'src/modules/user/user.entity';

@Injectable()
export class OtpService {

    constructor(
        @InjectRepository(OtpEntity) private otpRepo: Repository<OtpEntity>,
        @InjectRepository(UserEntity) private userRepo: Repository<UserEntity>,
        private configService: ConfigService,
        private eventEmitter: EventEmitter2
    ) {

    }



    async save(email: string, otp: number): Promise<void> {
        const otpEntity = this.otpRepo.create({ email, otp });
        await this.otpRepo.save(otpEntity);
    }

    async validate(email: string, otp: number): Promise<Object | null> {
        const otps = await this.otpRepo.find({ where: { email } });
        let dist = await this.userRepo.findOne({
            where: { email, active: true },
            relations: ['role', 'role.module.modulePageConnection.action']
        })

        if (otps.length > 0 && dist) {
            const latestOtp = otps[otps.length - 1];
            const otpGeneratedAt = latestOtp.createdAt;
            const now = new Date();

            // Check if OTP is still valid (10 minutes)
            const time = this.configService.get('EXPIRE_TIME') * 60 * 1000; // 10 minutes in milliseconds
            if (latestOtp.otp == otp && now.getTime() - otpGeneratedAt.getTime() < time) {
                await this.otpRepo.remove(latestOtp);
                this.clean(email)
                return dist;
            }
        }

        return null;
    }

    async clean(email: string): Promise<void> {
        const otps = await this.otpRepo.find({ where: { email } });
        if (otps.length > 0) {
            await this.otpRepo.remove(otps);
        }
    }

    async sendOtp(email: string) {
        const otp = generateRandomNumbers()
        
        if (email === 'testuser@yopmail.com') {
            // this section is only for the use of demo boilerplate code remove this once used for real projects
            await this.save(email, otp);
            this.eventEmitter.emit(events.loginDistributorOtp, {
                to: email,
                otp: otp
            })
            return { success: true }
        }

        const dist = await this.userRepo.findOne({ where: { email, active: true } })

        try {
            if (dist) {
                await this.save(email, otp);
                // this.mailService.sendOTPEmail(email, otp)
                this.eventEmitter.emit(events.loginDistributorOtp, {
                    to: email,
                    otp: otp
                })

                return { success: true }
            } else {
                return { success: false, message: "Error Logging in. Please check the credentials or get in touch with the administrator" }
            }

        } catch (error) {

            return { message: "Error Logging in. Please check the credentials or get in touch with the administrator" }
        }
    }
}

