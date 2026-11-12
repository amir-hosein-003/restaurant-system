import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { MenuModule } from './menu/menu.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { SettingsModule } from './settings/settings.module';
import { UploadsModule } from './uploads/uploads.module';
import { TablesModule } from './tables/tables.module';
import { UsersModule } from './users/users.module';
import { PasswordChangeModule } from './password-change/password-change.module';
import { User } from './users/user.entity';
import { PendingPasswordChange } from './password-change/pending-password-change.entity';
import { Category } from './categories/category.entity';
import { MenuItem } from './menu/menu-item.entity';
import { Order } from './orders/order.entity';
import { OrderItem } from './orders/order-item.entity';
import { Payment } from './payments/payment.entity';
import { RestaurantSettings } from './settings/restaurant-settings.entity';
import { Table } from './tables/table.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env' }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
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
        synchronize: config.get('NODE_ENV') !== 'production',
        // logging: config.get('NODE_ENV') === 'development',

        // logging: ['query', 'error'],
        maxQueryExecutionTime: 1000,
      }),
    }),
    AuthModule,
    CategoriesModule,
    MenuModule,
    OrdersModule,
    PaymentsModule,
    AnalyticsModule,
    SettingsModule,
    UploadsModule,
    TablesModule,
    UsersModule,
    PasswordChangeModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
