import { IsString, Matches, MinLength } from 'class-validator';
import {
  OTP_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MIN_LENGTH_MESSAGE,
} from '@restaurant/types';

export class RequestPasswordChangeDto {
  @IsString({ message: 'رمز عبور فعلی الزامی است' })
  currentPassword: string;

  @IsString({ message: 'رمز عبور جدید الزامی است' })
  @MinLength(PASSWORD_MIN_LENGTH, { message: PASSWORD_MIN_LENGTH_MESSAGE })
  newPassword: string;
}

export class VerifyPasswordChangeDto {
  /** کد یکبارمصرف؛ همیشه رشته می‌ماند تا صفر ابتدایی حفظ شود */
  @IsString({ message: 'کد تأیید الزامی است' })
  @Matches(new RegExp(`^\\d{${OTP_LENGTH}}$`), {
    message: `کد تأیید باید ${OTP_LENGTH} رقم باشد`,
  })
  otp: string;
}
