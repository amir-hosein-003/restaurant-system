import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ThrottlerException } from '@nestjs/throttler';

/**
 * محدودکننده نرخ درخواست بر اساس هویت کاربر احراز هویت‌شده.
 *
 * ThrottlerGuard پیش‌فرض فقط بر اساس IP ردیابی می‌کند که برای محدودیت
 * «هر مدیر هر ۱۲۰ ثانیه یک کد» کافی نیست (چند مدیر می‌توانند پشت یک IP
 * باشند و برعکس، یک مدیر می‌تواند IP خود را عوض کند). این گارد کلید
 * ردیابی را به شناسه کاربر تغییر می‌دهد.
 *
 * این گارد باید پس از JwtAuthGuard اجرا شود تا req.user مقدار داشته باشد.
 */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    const user = req.user as { id?: string } | undefined;
    if (!user?.id) {
      // اگر به هر دلیلی کاربر احراز هویت نشده باشد، به‌جای ردیابی نادرست
      // با IP، درخواست رد می‌شود؛ این مسیر نباید در حالت عادی رخ دهد.
      throw new ThrottlerException('امکان شناسایی کاربر برای محدودیت درخواست وجود ندارد');
    }
    return `user:${user.id}`;
  }
}
