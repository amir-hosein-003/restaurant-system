import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { PendingPasswordChange } from './pending-password-change.entity';
import { PasswordChangeService } from './password-change.service';
import { PasswordChangeController } from './password-change.controller';
import { OtpNotifierService } from './otp-notifier.service';

@Module({
  imports: [TypeOrmModule.forFeature([PendingPasswordChange, User])],
  controllers: [PasswordChangeController],
  providers: [PasswordChangeService, OtpNotifierService],
})
export class PasswordChangeModule {}
