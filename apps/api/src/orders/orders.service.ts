import {
  ORDER_STATUS_TRANSITIONS,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '@restaurant/types';
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Payment } from '../payments/payment.entity';
import { MenuService } from '../menu/menu.service';
import { SettingsService } from '../settings/settings.service';
import { Table } from '../tables/table.entity';
import { CreateOrderDto, UpdateOrderStatusDto, OrdersQueryDto } from './dto/order.dto';
import { OrdersGateway } from './orders.gateway';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem) private orderItemsRepo: Repository<OrderItem>,
    @InjectRepository(Payment) private paymentsRepo: Repository<Payment>,
    @InjectRepository(Table) private tablesRepo: Repository<Table>,
    private menuService: MenuService,
    private settingsService: SettingsService,
    private dataSource: DataSource,
    private readonly ordersGateway: OrdersGateway,
  ) {}

  async create(dto: CreateOrderDto) {
    let table: Table | null = null;
    if (dto.tableCode) {
      table = await this.tablesRepo.findOne({ where: { code: dto.tableCode } });
      if (!table) {
        throw new BadRequestException('کد میز نامعتبر است');
      }
      if (!table.isActive) {
        throw new BadRequestException('این میز غیرفعال است');
      }
      if (!table.allowOrders) {
        throw new BadRequestException('این میز اجازه ثبت سفارش ندارد');
      }
      const activeOrder = await this.ordersRepo.findOne({
        where: {
          tableId: table.id,
          status: In([
            OrderStatus.PENDING,
            OrderStatus.CONFIRMED,
            OrderStatus.PREPARING,
            OrderStatus.READY,
          ]),
        },
      });
      if (activeOrder) {
        throw new BadRequestException('این میز در حال حاضر مشغول است');
      }
    }
    const settings = await this.settingsService.get();
    if (!settings.orderingEnabled) {
      throw new BadRequestException('سفارش‌گیری در حال حاضر غیرفعال است');
    }

    if (dto.paymentMethod === PaymentMethod.ONLINE && !settings.onlinePaymentEnabled) {
      throw new BadRequestException('پرداخت آنلاین در حال حاضر غیرفعال است');
    }
    if (dto.paymentMethod === PaymentMethod.POS && !settings.posPaymentEnabled) {
      throw new BadRequestException('پرداخت با کارت‌خوان در حال حاضر غیرفعال است');
    }

    const menuItemIds = dto.items.map((i) => i.menuItemId);
    const menuItems = await this.menuService.findByIds(menuItemIds);

    if (menuItems.length !== menuItemIds.length) {
      throw new BadRequestException('برخی از آیتم‌های سفارش یافت نشدند');
    }

    const menuMap = new Map(menuItems.map((m) => [m.id, m]));
    let totalAmount = 0;
    const orderItems: Partial<OrderItem>[] = [];

    for (const item of dto.items) {
      const menuItem = menuMap.get(item.menuItemId)!;
      if (!menuItem.isAvailable) {
        throw new BadRequestException(`«${menuItem.name}» در حال حاضر موجود نیست`);
      }
      console.log('1. menuItem: ', menuItem);
      console.log('2. item: ', item);
      const unitPrice = Number(menuItem.price);
      console.log('3. unitPrice: ', unitPrice);
      const totalPrice = unitPrice * item.quantity;
      console.log('4. totalPrice: ', totalPrice);
      totalAmount += totalPrice;
      console.log('5. totalAmount: ', totalAmount);
      orderItems.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
      });
      console.log('6. orderItems: ', orderItems);
    }

    return this.dataSource.transaction(async (manager) => {
      const maxResult = await manager
        .createQueryBuilder(Order, 'order')
        .select('MAX(order.orderNumber)', 'max')
        .getRawOne();
      const orderNumber = (Number(maxResult?.max) || 1000) + 1;

      const order = manager.create(Order, {
        orderNumber,
        status: OrderStatus.PENDING,
        totalAmount,
        tableId: table ? table.id : undefined,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        customerNote: dto.customerNote,
      });
      const savedOrder = await manager.save(order);

      const items = orderItems.map((oi) =>
        manager.create(OrderItem, { ...oi, orderId: savedOrder.id }),
      );
      await manager.save(items);
      console.log('7. items: ', items);

      const payment = manager.create(Payment, {
        orderId: savedOrder.id,
        method: dto.paymentMethod,
        status: PaymentStatus.PENDING,
        amount: totalAmount,
      });
      await manager.save(payment);
      console.log('8. payment: ', payment);

      console.log('9. savedOrder: ', savedOrder);

      // return await this.findOne(savedOrder.id);
      const orderWithRelations = await manager.findOne(Order, {
        where: { id: savedOrder.id },
        relations: ['items', 'payment', 'table'],
      });

      if (!orderWithRelations) {
        throw new NotFoundException('سفارش یافت نشد');
      }

      return this.formatOrder(orderWithRelations);
    });
  }

  async findAll(query: OrdersQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.ordersRepo
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('order.payment', 'payment')
      .leftJoinAndSelect('order.table', 'table')
      .orderBy('order.createdAt', 'DESC');

    if (query.status) {
      qb.andWhere('order.status = :status', { status: query.status });
    }
    if (query.paymentMethod) {
      qb.andWhere('payment.method = :method', { method: query.paymentMethod });
    }
    if (query.search) {
      qb.andWhere(
        '(CAST(order.orderNumber AS TEXT) ILIKE :search OR order.customerName ILIKE :search OR order.customerPhone ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }
    if (query.fromDate) {
      qb.andWhere('order.createdAt >= :fromDate', { fromDate: query.fromDate });
    }
    if (query.toDate) {
      qb.andWhere('order.createdAt <= :toDate', { toDate: `${query.toDate}T23:59:59` });
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();
    return {
      data: data.map(this.formatOrder),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const order = await this.ordersRepo.findOne({
      where: { id },
      relations: ['items', 'payment', 'table'],
    });
    if (!order) throw new NotFoundException('سفارش یافت نشد');
    return this.formatOrder(order);
  }

  async findOneByOrderNumber(orderNumber: number) {
    const order = await this.ordersRepo.findOne({
      where: { orderNumber: Number(orderNumber) },
      relations: ['items', 'payment', 'table'],
    });
    if (!order) throw new NotFoundException('سفارش یافت نشد');

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      orderItems: order.items,
    };
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.ordersRepo.findOne({
      where: { id },
      relations: ['payment'],
    });
    if (!order) throw new NotFoundException('سفارش یافت نشد');

    const allowed = ORDER_STATUS_TRANSITIONS[order.status];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `تغییر وضعیت از «${order.status}» به «${dto.status}» مجاز نیست`,
      );
    }

    order.status = dto.status;

    if (dto.status === OrderStatus.COMPLETED && order.payment?.method === PaymentMethod.POS) {
      if (order.payment.status === PaymentStatus.PENDING) {
        order.payment.status = PaymentStatus.PAID;
        await this.paymentsRepo.save(order.payment);
      }
    }

    if (dto.status === OrderStatus.CANCELLED && order.payment) {
      if (order.payment.status === PaymentStatus.PENDING) {
        order.payment.status = PaymentStatus.CANCELLED;
        await this.paymentsRepo.save(order.payment);
      }
    }

    const updatedOrder = await this.ordersRepo.save(order);

    this.ordersGateway.emitOrderStatusUpdated({
      orderNumber: updatedOrder.orderNumber,
      status: updatedOrder.status,
      orderItems: order.items,
    });

    return this.findOne(id);
  }

  async confirmPosPayment(orderId: string) {
    const order = await this.ordersRepo.findOne({
      where: { id: orderId },
      relations: ['payment'],
    });
    if (!order) throw new NotFoundException('سفارش یافت نشد');
    if (!order.payment || order.payment.method !== PaymentMethod.POS) {
      throw new BadRequestException('این سفارش پرداخت کارت‌خوان ندارد');
    }
    if (order.payment.status === PaymentStatus.PAID) {
      throw new BadRequestException('پرداخت قبلاً تأیید شده است');
    }

    order.payment.status = PaymentStatus.PAID;
    await this.paymentsRepo.save(order.payment);

    if (order.status === OrderStatus.PENDING) {
      order.status = OrderStatus.CONFIRMED;
      const updatedOrder = await this.ordersRepo.save(order);

      this.ordersGateway.emitOrderStatusUpdated({
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
        orderItems: order.items,
      });
    }

    return this.findOne(orderId);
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
      tableId: order.tableId,
      table: order.table
        ? {
            id: order.table.id,
            name: order.table.name,
            code: order.table.code,
            isActive: order.table.isActive,
            allowOrders: order.table.allowOrders,
            status: 'EMPTY',
            createdAt: order.table.createdAt.toISOString(),
            updatedAt: order.table.updatedAt.toISOString(),
          }
        : undefined,
      items: order.items?.map((i) => ({
        id: i.id,
        menuItemId: i.menuItemId,
        name: i.name,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
        totalPrice: Number(i.totalPrice),
      })),
      payment: order.payment
        ? {
            id: order.payment.id,
            orderId: order.payment.orderId,
            method: order.payment.method,
            status: order.payment.status,
            amount: Number(order.payment.amount),
            authority: order.payment.authority,
            refId: order.payment.refId,
            createdAt: order.payment.createdAt,
            updatedAt: order.payment.updatedAt,
          }
        : undefined,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
