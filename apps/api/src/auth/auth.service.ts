import {
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { LoginDto } from './dto/login.dto';
import { hashPassword, verifyPassword } from './password.util';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.usersRepo.findOne({ where: { email: dto.email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('ایمیل یا رمز عبور اشتباه است');
    }

    const valid = await verifyPassword(dto.password, user.passwordHash);
    if (!valid) {
      this.logger.warn(`Failed login attempt for ${dto.email}`);
      throw new UnauthorizedException('ایمیل یا رمز عبور اشتباه است');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async createUser(email: string, password: string, name: string, role: User['role']) {
    const hash = await hashPassword(password);
    const user = this.usersRepo.create({
      email,
      passwordHash: hash,
      name,
      role,
    });
    return this.usersRepo.save(user);
  }
}
