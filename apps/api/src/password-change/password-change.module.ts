import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { PendingPasswordChange } from './pending-password-change.entity';
import { PasswordChangeService } from './password-change.service';
import { PasswordChangeController } from './password-change.controller';
import { SmsModule } from '@/sms/sms.module';

@Module({
  imports: [TypeOrmModule.forFeature([PendingPasswordChange, User]), SmsModule],
  controllers: [PasswordChangeController],
  providers: [PasswordChangeService],
})
export class PasswordChangeModule {}
