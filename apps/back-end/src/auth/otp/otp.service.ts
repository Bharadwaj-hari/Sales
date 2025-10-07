import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OtpEntity } from './otp.entity';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
 
import { EventEmitter2, EventEmitterReadinessWatcher } from '@nestjs/event-emitter';
import { events } from 'src/config/enum/events.enum';
 
import { generateRandomNumbers } from 'src/util/util';
 
import { UserEntity } from '../../modules/user/user.entity';
import * as fs from 'fs';
@Injectable()
export class OtpService {
  private  rawData;
  private  jsonData;
 
  constructor(
    @InjectRepository(OtpEntity) private otpRepo: Repository<OtpEntity>,
    @InjectRepository(UserEntity) private userRepo: Repository<UserEntity>,
    private configService: ConfigService,
    private eventEmitter: EventEmitter2,
  ) {
       // this.rawData = fs.readFileSync('./role.config.json', 'utf-8');
    // this.jsonData = JSON.parse(this.rawData);
    const filePath = path.resolve(process.cwd(), 'role.config.json');
    this.rawData = fs.readFileSync(filePath, 'utf-8');
    this.jsonData = JSON.parse(this.rawData);

 
  }
 
 
 
  async save(email: string, otp: number): Promise<void> {
    // console.log('Saving OTP for:', email, 'OTP:', otp);
    const otpEntity = this.otpRepo.create({ email, otp });
    await this.otpRepo.save(otpEntity);
  }
 
  async validateUser(
    email: string,
    otp: number,
  ) {
  // ): Promise<EmployeeEntity | OwnerEntity | adminEntity | DistributorEntity | InstallerEntity | null> {
    console.log("Validate user ")
    try {
      const otps = await this.otpRepo.find({
        where: { email },
        order: { createdAt: 'DESC' },
      });
 
      if (otps.length === 0) return null;
 
      let user=await this.userRepo.findOne({where:{email}})
 
     
      if (!user) return null;
 
      const latestOtp = otps[0];
      const now = new Date();
 
      const expiry = (this.configService.get('EXPIRE_TIME') || 5) * 60 * 1000;
      console.log('Created at:', latestOtp.createdAt, 'Now:', now, 'Expiry:', expiry);
 
      const isOtpValid =
        latestOtp.otp === otp &&
        now.getTime() - latestOtp.createdAt.getTime() < expiry;
 
      if (isOtpValid) {
        await this.otpRepo.remove(latestOtp);
        this.clean(email);
        let access=this.jsonData.filter((v)=>v.role==user.role)[0]
       //console.log(access);
        // const uniqueFrontEndRoutes = Array.from(
        //   new Set(access.map(entry => entry.frontEndRoute))
        //       );
        return {...user, access: access}
      }
 
      return null;
    } catch (error) {
      console.error('Validate User error:', error);
      throw error;
    }
  }
 
  async clean(email: string): Promise<void> {
    const otps = await this.otpRepo.find({ where: { email } });
    if (otps.length > 0) {
      await this.otpRepo.remove(otps);
    }
  }
 
  async sendOtp(email: string) {
    const otp = generateRandomNumbers();
    // const otp = 123456;
    // Check if email exists in either employee or owner
   
    try {
        let user=await this.userRepo.findOne({where:{email}})
      if (user) {
        await this.save(email, otp);
        this.eventEmitter.emit(events.otpLogin, {
          to: email,
          otp: otp
        });
        // console.log('employee found', employee, owner, admin, distributor, installer);
        return { success: true, message: "Email Sent Successfully" };
      }else{
         return { success: false, message: "Please check the credentials or get in touch with the administrator" };
      }
    } catch (error) {
      return { success: false, message: "Error Logging in. Please check the credentials or get in touch with the administrator" };
    }
  }
}
 
