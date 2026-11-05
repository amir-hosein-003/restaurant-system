import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * مسئول تحویل کد یکبارمصرف به کاربر.
 *
 * در حال حاضر هیچ سرویس پیامکی در پروژه وجود ندارد، بنابراین تحویل واقعی
 * انجام نمی‌شود و کد فقط در کنسول (فقط در محیط توسعه) ثبت می‌شود.
 * منطق تغییر رمز عبور به این سرویس وابسته است، نه به نحوه ارسال؛ بنابراین
 * افزودن یک ارائه‌دهنده پیامک در آینده فقط نیاز به تغییر همین کلاس دارد.
 */
@Injectable()
export class OtpNotifierService {
  private readonly logger = new Logger(OtpNotifierService.name);

  constructor(private config: ConfigService) {}

  async send(user: { id: string; phone: string }, otp: string): Promise<void> {
    const isProduction = this.config.get('NODE_ENV') === 'production';

    if (isProduction) {
      // در محیط تولید هیچ‌گاه کد در لاگ ثبت نمی‌شود.
      this.logger.log(`OTP generated for user ${user.id} (delivery provider not configured)`);
      return;
    }

    this.logger.warn(
      `[DEV ONLY] OTP for user ${user.id} (${user.phone}): ${otp} — هیچ پیامکی ارسال نشده است`,
    );
  }
}
