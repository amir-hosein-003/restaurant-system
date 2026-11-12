import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Payment } from '../payments/payment.entity';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { MenuModule } from '../menu/menu.module';
import { SettingsModule } from '../settings/settings.module';
import { Table } from '../tables/table.entity';
import { TablesModule } from '../tables/tables.module';
import { OrdersGateway } from './orders.gateway';
import { MenuItem } from '@/menu/menu-item.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, Payment, Table, MenuItem]),
    MenuModule,
    SettingsModule,
    TablesModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService, OrdersGateway],
  exports: [OrdersService],
})
export class OrdersModule {}
