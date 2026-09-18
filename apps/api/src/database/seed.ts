import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { User } from '../users/user.entity';
import { Category } from '../categories/category.entity';
import { MenuItem } from '../menu/menu-item.entity';
import { Order } from '../orders/order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { Payment } from '../payments/payment.entity';
import { RestaurantSettings } from '../settings/restaurant-settings.entity';
import { Table } from '../tables/table.entity';
import { UserRole } from '@restaurant/types';
import { hashPassword } from '../auth/password.util';

config({ path: 'C:/Users/dell/Projects/restaurant-system/.env' });

const dataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [User, Category, MenuItem, Order, OrderItem, Payment, RestaurantSettings, Table],
  synchronize: true,
});

async function seed() {
  await dataSource.initialize();
  console.log('Seeding database...');

  const userRepo = dataSource.getRepository(User);
  const categoryRepo = dataSource.getRepository(Category);
  const menuRepo = dataSource.getRepository(MenuItem);
  const settingsRepo = dataSource.getRepository(RestaurantSettings);

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@restaurant.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';
  const existingAdmin = await userRepo.findOne({
    where: { email: adminEmail },
  });
  if (!existingAdmin) {
    const hash = await hashPassword(adminPassword);
    await userRepo.save(
      userRepo.create({
        email: adminEmail,
        passwordHash: hash,
        name: 'مدیر سیستم',
        role: UserRole.ADMIN,
      }),
    );
    console.log('Admin user created');
  } else if (!existingAdmin.passwordHash.startsWith('scrypt:')) {
    existingAdmin.passwordHash = await hashPassword(adminPassword);
    await userRepo.save(existingAdmin);
    console.log('Admin password hash migrated');
  }

  const categoriesData = [
    { name: 'صبحانه', slug: 'breakfast', sortOrder: 1 },
    { name: 'غذای اصلی', slug: 'main', sortOrder: 2 },
    { name: 'پیتزا', slug: 'pizza', sortOrder: 3 },
    { name: 'برگر', slug: 'burger', sortOrder: 4 },
    { name: 'نوشیدنی', slug: 'drinks', sortOrder: 5 },
    { name: 'دسر', slug: 'dessert', sortOrder: 6 },
  ];

  const categories: Record<string, Category> = {};
  for (const cat of categoriesData) {
    let category = await categoryRepo.findOne({ where: { slug: cat.slug } });
    if (!category) {
      category = await categoryRepo.save(categoryRepo.create(cat));
    }
    categories[cat.slug] = category;
  }

  const menuItems = [
    {
      name: 'املت سبزیجات',
      ingredients: 'تخم‌مرغ، فلفل دلمه، قارچ، پنیر',
      price: 185000,
      category: 'breakfast',
    },
    {
      name: 'صبحانه ایرانی',
      ingredients: 'پنیر، گردو، عسل، کره، نان سنگک',
      price: 220000,
      category: 'breakfast',
    },
    {
      name: 'چلو کباب کوبیده',
      ingredients: 'گوشت گوسفندی، برنج ایرانی، گوجه، فلفل',
      price: 450000,
      category: 'main',
    },
    {
      name: 'زرشک پلو با مرغ',
      ingredients: 'مرغ، برنج، زرشک، زعفران',
      price: 380000,
      category: 'main',
    },
    {
      name: 'پاستا آلفردو',
      ingredients: 'پasta، سس آلفردو، مرغ، قارچ',
      price: 320000,
      category: 'main',
    },
    {
      name: 'پیتزا مارگاریتا',
      ingredients: 'پنیر موزارلا، گوجه، ریحان',
      price: 290000,
      category: 'pizza',
    },
    {
      name: 'پیتزا پپرونی',
      ingredients: 'پپرونی، پنیر، سس گوجه',
      price: 350000,
      category: 'pizza',
    },
    {
      name: 'برگر ویژه',
      ingredients: 'گوشت، پنیر، کاهو، گوجه، سس مخصوص',
      price: 280000,
      category: 'burger',
    },
    {
      name: 'چیزبرگر دوبل',
      ingredients: 'دو عدد گوشت، پنیر چدار، پیاز کاراملی',
      price: 380000,
      category: 'burger',
    },
    { name: 'اسپرسو', ingredients: 'دانه قهوه 100% عربیکا', price: 85000, category: 'drinks' },
    { name: 'لاته', ingredients: 'اسپرسو، شیر بخار', price: 120000, category: 'drinks' },
    { name: 'آب‌میوه طبیعی پرتقال', ingredients: 'پرتقال تازه', price: 95000, category: 'drinks' },
    { name: 'کیک شکلاتی', ingredients: 'شکلات، خامه، آرد', price: 150000, category: 'dessert' },
    { name: 'پاناکوتا', ingredients: 'خامه، وانیل، توت‌فرنگی', price: 165000, category: 'dessert' },
  ];

  for (const [index, item] of menuItems.entries()) {
    const existing = await menuRepo.findOne({ where: { name: item.name } });
    if (!existing) {
      await menuRepo.save(
        menuRepo.create({
          name: item.name,
          ingredients: item.ingredients,
          price: item.price,
          categoryId: categories[item.category].id,
          isAvailable: true,
          sortOrder: index,
        }),
      );
    }
  }

  const settingsCount = await settingsRepo.count();
  if (settingsCount === 0) {
    await settingsRepo.save(
      settingsRepo.create({
        restaurantName: 'کافه رستوران نون',
        description: 'بهترین طعم‌ها با مواد اولیه تازه',
        phone: '۰۲۱-۱۲۳۴۵۶۷۸',
        address: 'تهران، خیابان ولیعصر',
        orderingEnabled: true,
        onlinePaymentEnabled: true,
        posPaymentEnabled: true,
      }),
    );
  }

  console.log('Seed completed!');
  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
