import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import MelipayamakApi from 'melipayamak';

@Injectable()
export class SmsService {
  private readonly sms;

  constructor(private readonly configService: ConfigService) {
    const username = this.configService.get<string>('SMS_USERNAME');
    const password = this.configService.get<string>('SMS_PASSWORD');

    const api = new MelipayamakApi(username, password);

    this.sms = api.sms();
  }

  async sendOtp(phone: string, otp: string) {
    console.log({ phone, otp });
    const from = this.configService.get('SMS_FROM');
    const text = `
      کد تایید: ${otp}
      لغو11
    `;

    try {
      const result = await this.sms.send(phone, from, text);
      console.log(result);
      return result;
    } catch {
      throw new ServiceUnavailableException({
        code: 'SMS_SERVICE_UNAVAILABLE',
      });
    }
  }
}
