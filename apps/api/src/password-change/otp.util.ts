import { randomInt } from 'crypto';
import { OTP_LENGTH } from '@restaurant/types';

/** بازه معتبر یک کد یکبارمصرف */
export const OTP_TTL_MS = 5 * 60 * 1000;

/** حداکثر تلاش برای تأیید یک کد یکبارمصرف */
export const OTP_MAX_ATTEMPTS = 5;

/**
 * تولید کد یکبارمصرف عددی با طول ثابت.
 *
 * از randomInt رمزنگاری‌شده استفاده می‌شود (نه Math.random) و نتیجه با
 * padStart صفرهای ابتدایی را حفظ می‌کند؛ بنابراین «01234» یک کد معتبر است.
 */
export function generateOtp(length = OTP_LENGTH): string {
  const max = 10 ** length;
  return randomInt(0, max).toString().padStart(length, '0');
}

/** بررسی این‌که ورودی دقیقاً یک کد عددی با طول مورد انتظار است */
export function isValidOtpFormat(value: string, length = OTP_LENGTH): boolean {
  return new RegExp(`^\\d{${length}}$`).test(value);
}
