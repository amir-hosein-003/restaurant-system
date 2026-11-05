import { User } from '../users/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

/**
 * هدف درخواست کد یکبارمصرف. در حال حاضر فقط تغییر رمز عبور، اما برای
 * افزودن اهداف دیگر (مثلاً ورود دو مرحله‌ای) نیازی به تغییر ساختار نیست.
 */
export enum OtpPurpose {
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
}

/**
 * یک درخواست در انتظار تغییر رمز عبور.
 *
 * هیچ‌گاه رمز عبور یا کد یکبارمصرف به صورت متن ساده ذخیره نمی‌شود؛
 * فقط hash رمز جدید و hash کد یکبارمصرف نگهداری می‌شوند تا در صورت
 * نشت داده، مقدار قابل استفاده‌ای در اختیار مهاجم قرار نگیرد.
 */
@Entity('pending_password_changes')
@Index(['userId', 'purpose'], { unique: true, where: '"consumedAt" IS NULL' })
export class PendingPasswordChange {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'enum', enum: OtpPurpose, default: OtpPurpose.PASSWORD_CHANGE })
  purpose: OtpPurpose;

  /** hash کد یکبارمصرف پنج رقمی (scrypt، با همان ابزار رمزنگاری پروژه) */
  @Column()
  otpHash: string;

  /** hash رمز عبور جدید که پس از تأیید کد، مستقیماً روی کاربر اعمال می‌شود */
  @Column()
  pendingPasswordHash: string;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'int', default: 5 })
  maxAttempts: number;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  /** زمان مصرف شدن؛ پس از آن رکورد دیگر قابل استفاده نیست */
  @Column({ type: 'timestamptz', nullable: true })
  consumedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
