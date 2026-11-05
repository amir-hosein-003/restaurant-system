import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { hashPassword, verifyPassword } from '../auth/password.util';
import { OtpNotifierService } from './otp-notifier.service';
import { OtpPurpose, PendingPasswordChange } from './pending-password-change.entity';
import { OTP_MAX_ATTEMPTS, OTP_TTL_MS, generateOtp } from './otp.util';

@Injectable()
export class PasswordChangeService {
  private readonly logger = new Logger(PasswordChangeService.name);

  constructor(
    @InjectRepository(PendingPasswordChange)
    private pendingRepo: Repository<PendingPasswordChange>,
    private dataSource: DataSource,
    private otpNotifier: OtpNotifierService,
  ) {}

  /**
   * مرحله ۱: بررسی رمز فعلی، اعتبارسنجی رمز جدید و ارسال کد یکبارمصرف.
   * در پاسخ هیچ‌گاه کد یا hash رمز جدید بازگردانده نمی‌شود.
   */
  async requestOtp(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.dataSource.getRepository(User).findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('کاربر یافت نشد');

    const currentValid = await verifyPassword(currentPassword, user.passwordHash);
    if (!currentValid) {
      throw new UnauthorizedException('رمز عبور فعلی اشتباه است');
    }

    // شماره تلفن همیشه از رکورد خود کاربر خوانده می‌شود و هرگز از ورودی کلاینت.
    if (!user.phone) {
      throw new BadRequestException(
        'برای تغییر رمز عبور ابتدا باید شماره تلفن شخصی خود را در تنظیمات ثبت کنید',
      );
    }

    const isSameAsCurrent = await verifyPassword(newPassword, user.passwordHash);
    if (isSameAsCurrent) {
      throw new BadRequestException('رمز عبور جدید باید با رمز فعلی متفاوت باشد');
    }

    const otp = generateOtp();
    const [otpHash, pendingPasswordHash] = await Promise.all([
      hashPassword(otp),
      hashPassword(newPassword),
    ]);

    // درخواست فعال قبلی (در صورت وجود) باطل می‌شود تا هیچ‌گاه بیش از یک
    // درخواست معتبر همزمان برای یک مدیر وجود نداشته باشد.
    await this.pendingRepo.delete({ userId, consumedAt: IsNull() });

    const pending = this.pendingRepo.create({
      userId,
      purpose: OtpPurpose.PASSWORD_CHANGE,
      otpHash,
      pendingPasswordHash,
      attempts: 0,
      maxAttempts: OTP_MAX_ATTEMPTS,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      consumedAt: null,
    });
    await this.pendingRepo.save(pending);

    await this.otpNotifier.send({ id: user.id, phone: user.phone }, otp);

    return {
      message: 'کد تأیید ارسال شد',
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    };
  }

  /**
   * مرحله ۲: تأیید کد و اعمال رمز جدید.
   *
   * رمز جدید از رکورد سمت سرور خوانده می‌شود و هرگز از بدنه درخواست
   * پذیرفته نمی‌شود. مصرف کد و به‌روزرسانی رمز در یک تراکنش انجام می‌شود و
   * مصرف کد با یک به‌روزرسانی شرطی (consumedAt IS NULL) قطعی می‌شود تا دو
   * درخواست همزمان نتوانند یک کد را دو بار مصرف کنند.
   */
  async verifyOtp(userId: string, otp: string) {
    const pending = await this.pendingRepo.findOne({
      where: { userId, purpose: OtpPurpose.PASSWORD_CHANGE, consumedAt: IsNull() },
    });

    if (!pending) {
      throw new BadRequestException('درخواست تغییر رمز عبور یافت نشد یا منقضی شده است');
    }

    if (pending.expiresAt.getTime() <= Date.now()) {
      await this.pendingRepo.delete({ id: pending.id });
      throw new BadRequestException('کد تأیید منقضی شده است. لطفاً دوباره درخواست دهید');
    }

    if (pending.attempts >= pending.maxAttempts) {
      await this.pendingRepo.delete({ id: pending.id });
      throw new BadRequestException(
        'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً دوباره درخواست دهید',
      );
    }

    const otpValid = await verifyPassword(otp, pending.otpHash);
    if (!otpValid) {
      pending.attempts += 1;
      await this.pendingRepo.save(pending);
      const remaining = pending.maxAttempts - pending.attempts;
      throw new BadRequestException(
        remaining > 0
          ? `کد تأیید نادرست است. ${remaining} تلاش باقی مانده است`
          : 'کد تأیید نادرست است. تعداد تلاش‌ها به پایان رسید',
      );
    }

    const pendingPasswordHash = pending.pendingPasswordHash;

    await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .createQueryBuilder()
        .update(PendingPasswordChange)
        .set({ consumedAt: new Date() })
        .where('id = :id AND "consumedAt" IS NULL', { id: pending.id })
        .execute();

      // اگر رکورد دیگری آن را مصرف کرده باشد، affected صفر است و رمز تغییر نمی‌کند.
      if (!result.affected) {
        throw new BadRequestException('این کد قبلاً استفاده شده است');
      }

      const userResult = await manager
        .createQueryBuilder()
        .update(User)
        .set({ passwordHash: pendingPasswordHash })
        .where('id = :id', { id: userId })
        .execute();

      if (!userResult.affected) {
        throw new NotFoundException('کاربر یافت نشد');
      }
    });

    // پاک‌سازی نهایی داده‌های حساس باقی‌مانده.
    await this.pendingRepo.delete({ id: pending.id });
    this.logger.log(`Password changed for user ${userId}`);

    return { message: 'رمز عبور با موفقیت تغییر کرد' };
  }
}
