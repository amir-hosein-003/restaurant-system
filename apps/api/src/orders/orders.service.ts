import {
  ORDER_STATUS_TRANSITIONS,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '@restaurant/types';
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Payment } from '../payments/payment.entity';
import { MenuItem } from '../menu/menu-item.entity';
import { MenuService } from '../menu/menu.service';
import { SettingsService } from '../settings/settings.service';
import { Table } from '../tables/table.entity';
import { CreateOrderDto, UpdateOrderStatusDto, OrdersQueryDto } from './dto/order.dto';
import { OrdersGateway } from './orders.gateway';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem) private orderItemsRepo: Repository<OrderItem>,
    @InjectRepository(Payment) private paymentsRepo: Repository<Payment>,
    @InjectRepository(Table) private tablesRepo: Repository<Table>,
    @InjectRepository(MenuItem) private menuItemRepo: Repository<MenuItem>,
    private menuService: MenuService,
    private settingsService: SettingsService,
    private dataSource: DataSource,
    private readonly ordersGateway: OrdersGateway,
  ) {}

  async create(dto: CreateOrderDto) {
    // Use a single transaction for all operations to ensure atomicity
    // This prevents race conditions between table validation and order creation
    return this.dataSource.transaction(async (manager) => {
      let table: Table | null = null;

      if (dto.tableCode) {
        // Acquire lock on table within the same transaction
        const tableRecord = await manager
          .createQueryBuilder(Table, 'table')
          .setLock('pessimistic_write')
          .where({ code: dto.tableCode })
          .getOne();

        if (!tableRecord) {
          throw new BadRequestException('کد میز نامعتبر است');
        }
        if (!tableRecord.isActive) {
          throw new BadRequestException('این میز غیرفعال است');
        }
        if (!tableRecord.allowOrders) {
          throw new BadRequestException('این میز اجازه ثبت سفارش ندارد');
        }

        // Check for active orders with pessimistic lock - all within same transaction
        const activeOrder = await manager
          .createQueryBuilder(Order, 'order')
          .setLock('pessimistic_write', undefined, ['order'])
          .where({
            tableId: tableRecord.id,
            status: In([
              OrderStatus.PENDING,
              OrderStatus.CONFIRMED,
              OrderStatus.PREPARING,
              OrderStatus.READY,
            ]),
          })
          .getOne();

        if (activeOrder) {
          throw new BadRequestException('این میز در حال حاضر مشغول است');
        }

        table = tableRecord;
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

      // Check availability before transaction - stale read is acceptable here
      // Final validation happens inside the transaction
      for (const menuItem of menuItems) {
        if (!menuItem.isAvailable) {
          throw new BadRequestException(`«${menuItem.name}» در حال حاضر موجود نیست`);
        }
      }

      // Use database sequence for order number generation (inside transaction)
      const orderNumberResult = await manager.query(
        `SELECT nextval('order_number_seq') AS "orderNumber"`,
      );
      const orderNumber = Number(orderNumberResult[0]?.orderNumber) || 1001;

      // Re-validate menu items availability inside the transaction
      const freshMenuItems = await manager.find(MenuItem, {
        where: menuItemIds.map((id) => ({ id })),
      });

      if (freshMenuItems.length !== menuItemIds.length) {
        throw new BadRequestException('برخی از آیتم‌های سفارش دیگر موجود نیستند');
      }

      const unavailableItems = freshMenuItems.filter((item) => !item.isAvailable);
      if (unavailableItems.length > 0) {
        throw new BadRequestException(
          `آیتم‌های زیر دیگر موجود نیستند: ${unavailableItems.map((i) => i.name).join(', ')}`,
        );
      }

      const menuMap = new Map(freshMenuItems.map((m) => [m.id, m]));
      let totalAmount = 0;
      const orderItems: Partial<OrderItem>[] = [];

      for (const item of dto.items) {
        const menuItem = menuMap.get(item.menuItemId)!;
        const unitPrice = Number(menuItem.price);
        const totalPrice = unitPrice * item.quantity;
        totalAmount += totalPrice;
        orderItems.push({
          menuItemId: menuItem.id,
          name: menuItem.name,
          quantity: item.quantity,
          unitPrice,
          totalPrice,
        });
      }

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

      const payment = manager.create(Payment, {
        orderId: savedOrder.id,
        method: dto.paymentMethod,
        status: PaymentStatus.PENDING,
        amount: totalAmount,
      });
      await manager.save(payment);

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

  /**
   * Updates order status with conditional update to prevent lost updates.
   * Uses optimistic locking pattern to detect concurrent modifications.
   */
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    // First, get current order state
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

    // Conditional update - only update if status hasn't changed
    const result = await this.ordersRepo.createQueryBuilder()
      .update(Order)
      .set({ status: dto.status })
      .where('id = :id AND status = :currentStatus', {
        id: order.id,
        currentStatus: order.status,
      })
      .execute();

    if (!result.affected) {
      throw new BadRequestException('وضعیت سفارش توسط درخواست دیگری تغییر کرده است');
    }

    // Handle payment status transitions for POS
    if (dto.status === OrderStatus.COMPLETED && order.payment?.method === PaymentMethod.POS) {
      await this.paymentsRepo
        .createQueryBuilder()
        .update()
        .set({ status: PaymentStatus.PAID })
        .where('id = :id AND status = :currentStatus', {
          id: order.payment.id,
          currentStatus: PaymentStatus.PENDING,
        })
        .execute();
    }

    if (dto.status === OrderStatus.CANCELLED && order.payment) {
      if (order.payment.status === PaymentStatus.PENDING) {
        await this.paymentsRepo
          .createQueryBuilder()
          .update()
          .set({ status: PaymentStatus.CANCELLED })
          .where('id = :id AND status = :currentStatus', {
            id: order.payment.id,
            currentStatus: PaymentStatus.PENDING,
          })
          .execute();
      }
    }

    // Refresh order to get updated state
    const updatedOrder = await this.ordersRepo.findOne({
      where: { id },
      relations: ['items'],
    });

    if (updatedOrder) {
      this.ordersGateway.emitOrderStatusUpdated({
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
        orderItems: updatedOrder.items,
      });
    }

    return this.findOne(id);
  }

  // async confirmPosPayment(orderId: string) {
  //   return this.dataSource.transaction(async (manager) => {
  //     // Lock the order first, then payment - consistent lock ordering
  //     const order = await manager
  //       .createQueryBuilder(Order, 'order')
  //       .setLock('pessimistic_write', undefined, ['o'])
  //       .leftJoinAndSelect('order.payment', 'payment')
  //       .where({ id: orderId })
  //       .getOne();

  //     if (!order) {
  //       throw new NotFoundException('سفارش یافت نشد');
  //     }

  //     if (!order.payment || order.payment.method !== PaymentMethod.POS) {
  //       throw new BadRequestException('این سفارش پرداخت کارت‌خوان ندارد');
  //     }

  //     // Conditional update to confirm payment (only if still pending)
  //     const paymentUpdateResult = await manager
  //       .createQueryBuilder()
  //       .update(Payment)
  //       .set({ status: PaymentStatus.PAID })
  //       .where('id = :id AND status = :currentStatus', {
  //         id: order.payment.id,
  //         currentStatus: PaymentStatus.PENDING,
  //       })
  //       .execute();

  //     if (!paymentUpdateResult.affected) {
  //       if (order.payment.status === PaymentStatus.PAID) {
  //         throw new BadRequestException('پرداخت قبلاً تأیید شده است');
  //       }
  //       throw new BadRequestException('پرداخت تأیید نشد');
  //     }

  //     // Update order status to confirmed if still pending
  //     if (order.status === OrderStatus.PENDING) {
  //       const orderUpdateResult = await manager
  //         .createQueryBuilder()
  //         .update(Order)
  //         .set({ status: OrderStatus.CONFIRMED })
  //         .where('id = :id AND status = :currentStatus', {
  //           id: order.id,
  //           currentStatus: OrderStatus.PENDING,
  //         })
  //         .execute();

  //       if (orderUpdateResult.affected) {
  //         this.ordersGateway.emitOrderStatusUpdated({
  //           orderNumber: order.orderNumber,
  //           status: OrderStatus.CONFIRMED,
  //           orderItems: order.items,
  //         });
  //       }
  //     }

  //     return this.formatOrder(order);
  //   });
  // }

  async confirmPosPayment(orderId: string) {
    return this.dataSource.transaction(async (manager) => {
      // 1. Lock only the order row
      const order = await manager
        .createQueryBuilder(Order, 'o')
        .setLock('pessimistic_write')
        .where('o.id = :orderId', { orderId })
        .getOne();
  
      if (!order) {
        throw new NotFoundException('سفارش یافت نشد');
      }
  
      // 2. Load payment separately
      const payment = await manager.findOne(Payment, {
        where: { orderId },
      });
  
      if (!payment || payment.method !== PaymentMethod.POS) {
        throw new BadRequestException('این سفارش پرداخت کارت‌خوان ندارد');
      }
  
      // 3. Conditional payment update
      const paymentUpdateResult = await manager
        .createQueryBuilder()
        .update(Payment)
        .set({ status: PaymentStatus.PAID })
        .where('id = :id AND status = :currentStatus', {
          id: payment.id,
          currentStatus: PaymentStatus.PENDING,
        })
        .execute();
  
      if (!paymentUpdateResult.affected) {
        throw new BadRequestException(
          payment.status === PaymentStatus.PAID
            ? 'پرداخت قبلاً تأیید شده است'
            : 'پرداخت تأیید نشد',
        );
      }
  
      // 4. Confirm order
      if (order.status === OrderStatus.PENDING) {
        const orderUpdateResult = await manager
          .createQueryBuilder()
          .update(Order)
          .set({ status: OrderStatus.CONFIRMED })
          .where('id = :id AND status = :currentStatus', {
            id: order.id,
            currentStatus: OrderStatus.PENDING,
          })
          .execute();
  
        if (orderUpdateResult.affected) {
          this.ordersGateway.emitOrderStatusUpdated({
            orderNumber: order.orderNumber,
            status: OrderStatus.CONFIRMED,
            orderItems: await manager.find(OrderItem, {
              where: { orderId },
            }),
          });
        }
      }
  
      // 5. Synchronize in-memory entities
      payment.status = PaymentStatus.PAID;
      order.status = OrderStatus.CONFIRMED;
      order.payment = payment;
  
      return this.formatOrder(order);
    });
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

  /**
   * Creates an order atomically, handling duplicate submissions via request ID.
   * Uses an idempotency_keys table pattern for reliable duplicate detection.
   *
   * @param dto - The order creation data
   * @param requestId - A unique identifier for this order request (e.g., UUID)
   * @returns The created or existing order
   */
  async createWithIdempotency(dto: CreateOrderDto, requestId: string) {
    return this.dataSource.transaction(async (manager) => {
      // First check if this requestId was already processed
      const existingKey = await manager.query(
        `SELECT * FROM idempotency_keys WHERE key = $1`,
        [requestId],
      );

      if (existingKey.length > 0) {
        const existingOrder = await manager.findOne(Order, {
          where: { id: existingKey[0].order_id },
          relations: ['items', 'payment', 'table'],
        });
        if (existingOrder) {
          this.logger.log(
            `Returning existing order ${existingOrder.orderNumber} for requestId ${requestId}`,
          );
          return this.formatOrder(existingOrder);
        }
      }

      // Create order atomically with idempotency key
      const order = await this.create(dto);

      // Insert idempotency key - will throw unique constraint violation if already exists
      try {
        await manager.query(
          `INSERT INTO idempotency_keys (key, order_id, created_at) VALUES ($1, $2, $3)`,
          [requestId, order.id, new Date()],
        );
      } catch (_error) {
        // Key already exists - another transaction inserted it
        this.logger.log(`Idempotency key ${requestId} already exists`);
      }

      return order;
    });
  }
}
