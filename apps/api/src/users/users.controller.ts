import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsString } from 'class-validator';
import { UserRole } from '@restaurant/types';
import { JwtAuthGuard, RolesGuard } from '../auth/guards/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { UsersService } from './users.service';
import { CreateStaffDto, StaffQueryDto, UpdateStaffDto } from './dto/staff.dto';

class UpdatePhoneDto {
  @IsString({ message: 'شماره تلفن الزامی است' })
  phone: string;
}

interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  /**
   * دریافت اطلاعات کاربر جاری.
   */
  @Get('me')
  getMyProfile(@Req() req: { user: AuthenticatedUser }) {
    return this.usersService.findById(req.user.id);
  }

  /**
   * ثبت شماره تلفن شخصی کاربر جاری.
   *
   * این مسیر برای هر کاربر احراز هویت‌شده باز است، زیرا مدیر برای دریافت
   * کد یکبارمصرف تغییر رمز به آن نیاز دارد. عملیات فقط روی رکورد خود کاربر
   * (req.user.id) انجام می‌شود و شناسه از بدنه درخواست خوانده نمی‌شود.
   */
  @Patch('me/phone')
  updateOwnPhone(@Req() req: { user: AuthenticatedUser }, @Body() dto: UpdatePhoneDto) {
    return this.usersService.updateOwnPhone(req.user.id, dto.phone);
  }

  @Get('staff')
  @Roles(UserRole.ADMIN)
  findAllStaff(@Query() query: StaffQueryDto) {
    return this.usersService.findAllStaff(query);
  }

  @Post('staff')
  @Roles(UserRole.ADMIN)
  createStaff(@Body() dto: CreateStaffDto) {
    return this.usersService.createStaff(dto);
  }

  @Patch('staff/:id')
  @Roles(UserRole.ADMIN)
  updateStaff(@Param('id') id: string, @Body() dto: UpdateStaffDto) {
    return this.usersService.updateStaff(id, dto);
  }

  @Delete('staff/:id')
  @Roles(UserRole.ADMIN)
  deleteStaff(@Param('id') id: string) {
    return this.usersService.deleteStaff(id);
  }
}
