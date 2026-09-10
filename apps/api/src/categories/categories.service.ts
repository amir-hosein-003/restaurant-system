import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { MenuItem } from '../menu/menu-item.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private categoriesRepo: Repository<Category>,
    @InjectRepository(MenuItem) private menuItemsRepo: Repository<MenuItem>,
  ) {}

  findAll(includeInactive = false) {
    const where = includeInactive ? {} : { isActive: true };
    return this.categoriesRepo.find({
      where,
      order: { sortOrder: 'ASC', name: 'ASC' },
    });
  }

  async findOne(id: string) {
    const category = await this.categoriesRepo.findOne({ where: { id } });
    if (!category) throw new NotFoundException('دسته‌بندی یافت نشد');
    return category;
  }

  create(dto: CreateCategoryDto) {
    const category = this.categoriesRepo.create(dto);
    return this.categoriesRepo.save(category);
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const category = await this.findOne(id);
    Object.assign(category, dto);
    return this.categoriesRepo.save(category);
  }

  async remove(id: string) {
    const category = await this.findOne(id);
    const itemCount = await this.menuItemsRepo.count({ where: { categoryId: id } });
    if (itemCount > 0) {
      throw new BadRequestException(
        'این دسته‌بندی دارای آیتم منو است. ابتدا آیتم‌ها را منتقل یا حذف کنید.',
      );
    }
    await this.categoriesRepo.remove(category);
    return { success: true };
  }
}
