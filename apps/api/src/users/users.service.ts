import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole, type PaginatedResponse, type StaffUser } from '@restaurant/types';
import { User } from './user.entity';
import { hashPassword } from '../auth/password.util';
import { CreateStaffDto, StaffQueryDto, UpdateStaffDto } from './dto/staff.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private usersRepo: Repository<User>) {}

  /**
   * تنها شکل مجاز بازگرداندن کاربر. passwordHash هرگز از API بیرون نمی‌رود.
   */
  private toStaffUser(user: User): StaffUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  async findAllStaff(query: StaffQueryDto): Promise<PaginatedResponse<StaffUser>> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.usersRepo
      .createQueryBuilder('user')
      .where('user.role = :role', { role: UserRole.STAFF })
      .orderBy('user.createdAt', 'DESC');

    if (query.search) {
      qb.andWhere('(user.name ILIKE :search OR user.email ILIKE :search OR user.phone ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return {
      data: data.map((user) => this.toStaffUser(user)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * ایجاد حساب کارمند. نقش پیش‌فرض STAFF است، اما مدیران می‌توانند نقش ADMIN
   * را نیز انتخاب کنند.
   */
  async createStaff(dto: CreateStaffDto): Promise<StaffUser> {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.usersRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('کاربری با این ایمیل قبلاً ثبت شده است');
    }

    const user = this.usersRepo.create({
      email,
      name: dto.name.trim(),
      phone: dto.phone?.trim() || null,
      passwordHash: await hashPassword(dto.password),
      role: dto.role ?? UserRole.STAFF,
      isActive: dto.isActive ?? true,
    });

    return this.toStaffUser(await this.usersRepo.save(user));
  }

  /**
   * ویرایش کارمند.
   *
   * این مسیر تمام فیلدهای کارمند را قابل ویرایش می‌کند، از جمله نقش و فعال بودن.
   */
  async updateStaff(id: string, dto: UpdateStaffDto): Promise<StaffUser> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('کارمند یافت نشد');

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      if (email !== user.email) {
        const existing = await this.usersRepo.findOne({ where: { email } });
        if (existing) {
          throw new ConflictException('کاربری با این ایمیل قبلاً ثبت شده است');
        }
        user.email = email;
      }
    }

    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim() || null;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    if (dto.role !== undefined) user.role = dto.role;

    return this.toStaffUser(await this.usersRepo.save(user));
  }

  /**
   * به‌روزرسانی شماره تلفن شخصی خود کاربر. این تنها مسیری است که یک مدیر
   * می‌تواند شماره لازم برای دریافت کد یکبارمصرف را ثبت کند.
   */
  async updateOwnPhone(userId: string, phone: string): Promise<StaffUser> {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('کاربر یافت نشد');
    }

    const normalized = phone.trim();
    if (!normalized) {
      throw new BadRequestException('شماره تلفن نمی‌تواند خالی باشد');
    }

    user.phone = normalized;
    return this.toStaffUser(await this.usersRepo.save(user));
  }

  async findById(id: string): Promise<StaffUser> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');
    return this.toStaffUser(user);
  }

  /**
   * حذف کارمند.
   *
   * مدیران حذف نمی‌شوند تا امنیت سیستم حفظ شود.
   */
  async deleteStaff(id: string): Promise<void> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('کارمند یافت نشد');

    if (user.role !== UserRole.STAFF) {
      throw new BadRequestException('مدیران قابل حذف نیستند');
    }

    await this.usersRepo.remove(user);
  }
}
