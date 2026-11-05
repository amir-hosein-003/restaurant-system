import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { UserRole } from '@restaurant/types';
import { JwtAuthGuard, RolesGuard } from '../auth/guards/auth.guard';
import { Roles } from '../auth/roles.decorator';
import {
  RequestPasswordChangeDto,
  VerifyPasswordChangeDto,
} from './dto/password-change.dto';
import { PasswordChangeService } from './password-change.service';
import { UserThrottlerGuard } from './user-throttler.guard';

interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

@Controller('auth/password-change')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class PasswordChangeController {
  constructor(private passwordChangeService: PasswordChangeService) {}

  /**
   * محدودیت «هر مدیر هر ۱۲۰ ثانیه یک کد» با UserThrottlerGuard بر اساس
   * شناسه کاربر اعمال می‌شود. Throttler پیش‌فرض پروژه (بر اساس IP) حفظ شده
   * و به‌صورت سراسری تغییری نکرده است.
   */
  @Post('request')
  @UseGuards(UserThrottlerGuard)
  @Throttle({ default: { ttl: 120_000, limit: 1 } })
  request(@Req() req: { user: AuthenticatedUser }, @Body() dto: RequestPasswordChangeDto) {
    return this.passwordChangeService.requestOtp(
      req.user.id,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  /** محدودیت تلاش برای جلوگیری از حدس زدن کد، جدا از محدودیت درخواست است. */
  @Post('verify')
  @UseGuards(UserThrottlerGuard)
  @Throttle({ default: { ttl: 300_000, limit: 10 } })
  verify(@Req() req: { user: AuthenticatedUser }, @Body() dto: VerifyPasswordChangeDto) {
    return this.passwordChangeService.verifyOtp(req.user.id, dto.otp);
  }
}
