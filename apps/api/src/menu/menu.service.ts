import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MenuItem } from './menu-item.entity';
import { CreateMenuItemDto, UpdateMenuItemDto, MenuQueryDto } from './dto/menu.dto';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(MenuItem) private menuRepo: Repository<MenuItem>,
  ) {}

  async findAll(query: MenuQueryDto, adminView = false) {
    const page = query.page || 1;
    const limit = query.limit || (adminView ? 20 : 100);
    const skip = (page - 1) * limit;

    const qb = this.menuRepo
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.category', 'category')
      .orderBy('item.sortOrder', 'ASC')
      .addOrderBy('item.name', 'ASC');

    if (!adminView) {
      qb.andWhere('item.isAvailable = :available', { available: true });
      qb.andWhere('category.isActive = :catActive', { catActive: true });
    } else if (query.available === 'true') {
      qb.andWhere('item.isAvailable = :available', { available: true });
    } else if (query.available === 'false') {
      qb.andWhere('item.isAvailable = :available', { available: false });
    }

    if (query.categoryId) {
      qb.andWhere('item.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    if (query.search) {
      qb.andWhere('(item.name ILIKE :search OR item.ingredients ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return {
      data: data.map(this.formatItem),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const item = await this.menuRepo.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!item) throw new NotFoundException('آیتم منو یافت نشد');
    return this.formatItem(item);
  }

  async findByIds(ids: string[]) {
    return this.menuRepo.find({
      where: ids.map((id) => ({ id })),
      relations: ['category'],
    });
  }

  create(dto: CreateMenuItemDto) {
    const item = this.menuRepo.create(dto);
    return this.menuRepo.save(item).then(this.formatItem);
  }

  async update(id: string, dto: UpdateMenuItemDto) {
    const item = await this.menuRepo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('آیتم منو یافت نشد');
    Object.assign(item, dto);
    const saved = await this.menuRepo.save(item);
    return this.formatItem(saved);
  }

  async remove(id: string) {
    const item = await this.menuRepo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('آیتم منو یافت نشد');
    await this.menuRepo.remove(item);
    return { success: true };
  }

  private formatItem(item: MenuItem) {
    return {
      ...item,
      price: Number(item.price),
    };
  }
}
