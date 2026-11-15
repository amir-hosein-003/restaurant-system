import 'reflect-metadata';

import { DataSource } from 'typeorm';
import { join } from 'path';

import { User } from '../users/user.entity';
import { Category } from '../categories/category.entity';
import { MenuItem } from '../menu/menu-item.entity';
import { Order } from '../orders/order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { Payment } from '../payments/payment.entity';
import { RestaurantSettings } from '../settings/restaurant-settings.entity';
import { Table } from '../tables/table.entity';
import { PendingPasswordChange } from '../password-change/pending-password-change.entity';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [
    User,
    Category,
    MenuItem,
    Order,
    OrderItem,
    Payment,
    RestaurantSettings,
    Table,
    PendingPasswordChange,
  ],
  migrations: [join(__dirname, 'migrations', '*{.js,.ts}')],
  synchronize: false,
});