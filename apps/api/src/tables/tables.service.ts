import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderStatus } from '@restaurant/types';
import { Table } from './table.entity';
import { CreateTableDto, UpdateTableDto } from './dto/table.dto';
import { generateTableCode, getTableStatusFromOrders } from './table.utils';
import { Order } from '../orders/order.entity';

@Injectable()
export class TablesService {
  constructor(
    @InjectRepository(Table) private tablesRepo: Repository<Table>,
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
  ) {}

  async findAll() {
    const tables = await this.tablesRepo.find({
      order: { createdAt: 'ASC' },
      relations: ['orders'],
    });

    return tables.map((table) => this.formatTable(table));
  }

  async findOne(id: string) {
    const table = await this.tablesRepo.findOne({
      where: { id },
      relations: ['orders', 'orders.items', 'orders.payment'],
    });

    if (!table) throw new NotFoundException('میز یافت نشد');
    return this.formatTable(table);
  }

  async create(dto: CreateTableDto) {
    const code = dto.code ?? (await this.generateUniqueCode());
    if (!/^\d{5}$/.test(code)) {
      throw new BadRequestException('کد میز باید دقیقاً ۵ رقم باشد');
    }

    const existing = await this.tablesRepo.findOne({ where: { code } });
    if (existing) {
      throw new BadRequestException('این کد میز قبلاً استفاده شده است');
    }

    const table = this.tablesRepo.create({
      name: dto.name || `Table ${code}`,
      code,
      isActive: dto.isActive ?? true,
      allowOrders: dto.allowOrders ?? true,
    });

    return this.formatTable(await this.tablesRepo.save(table));
  }

  async update(id: string, dto: UpdateTableDto) {
    const table = await this.tablesRepo.findOne({ where: { id } });
    if (!table) throw new NotFoundException('میز یافت نشد');

    if (dto.code && dto.code !== table.code) {
      if (!/^\d{5}$/.test(dto.code)) {
        throw new BadRequestException('کد میز باید دقیقاً ۵ رقم باشد');
      }

      const existing = await this.tablesRepo.findOne({ where: { code: dto.code } });
      if (existing && existing.id !== id) {
        throw new BadRequestException('این کد میز قبلاً استفاده شده است');
      }
    }

    Object.assign(table, {
      ...dto,
      name: dto.name ?? table.name,
      code: dto.code ?? table.code,
      isActive: dto.isActive ?? table.isActive,
      allowOrders: dto.allowOrders ?? table.allowOrders,
    });

    return this.formatTable(await this.tablesRepo.save(table));
  }

  async remove(id: string) {
    const table = await this.tablesRepo.findOne({ where: { id } });
    if (!table) throw new NotFoundException('میز یافت نشد');

    table.isActive = false;
    table.allowOrders = false;
    await this.tablesRepo.save(table);

    return { success: true };
  }

  async getStatus(id: string) {
    const table = await this.tablesRepo.findOne({
      where: { id },
      relations: ['orders'],
    });

    if (!table) throw new NotFoundException('میز یافت نشد');

    return {
      id: table.id,
      code: table.code,
      status: getTableStatusFromOrders(table.orders ?? []),
      activeOrders: (table.orders ?? []).filter((order) =>
        [
          OrderStatus.PENDING,
          OrderStatus.CONFIRMED,
          OrderStatus.PREPARING,
          OrderStatus.READY,
        ].includes(order.status),
      ).length,
    };
  }

  async getOrders(id: string) {
    const table = await this.tablesRepo.findOne({
      where: { id },
      relations: ['orders', 'orders.items', 'orders.payment'],
    });

    if (!table) throw new NotFoundException('میز یافت نشد');

    return (table.orders ?? []).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ).map((order) => ({
      ...this.formatOrder(order),
      tableId: table.id,
      tableCode: table.code,
    }));
  }

  private async generateUniqueCode() {
    const existingCodes = (await this.tablesRepo.find({ select: ['code'] })).map((table) => table.code);
    return generateTableCode(existingCodes);
  }

  private formatOrder(order: Order) {
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      totalAmount: Number(order.totalAmount),
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerNote: order.customerNote,
      payment: order.payment
        ? {
            id: order.payment.id,
            orderId: order.payment.orderId,
            method: order.payment.method,
            status: order.payment.status,
            amount: Number(order.payment.amount),
          }
        : undefined,
      items: order.items?.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        totalPrice: Number(item.totalPrice),
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  private formatTable(table: Table) {
    const orders = table.orders ?? [];
    const activeOrders = orders.filter((order) =>
      [
        OrderStatus.PENDING,
        OrderStatus.CONFIRMED,
        OrderStatus.PREPARING,
        OrderStatus.READY,
      ].includes(order.status),
    );

    return {
      id: table.id,
      name: table.name,
      code: table.code,
      isActive: table.isActive,
      allowOrders: table.allowOrders,
      status: getTableStatusFromOrders(orders),
      activeOrder: activeOrders[0] ? this.formatOrder(activeOrders[0]) : null,
      orderCount: orders.length,
      activeOrderCount: activeOrders.length,
      createdAt: table.createdAt,
      updatedAt: table.updatedAt,
    };
  }
}
