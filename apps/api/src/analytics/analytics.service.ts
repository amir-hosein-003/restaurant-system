import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual } from 'typeorm';
import { OrderStatus, PaymentStatus, PaymentMethod } from '@restaurant/types';
import { Order } from '../orders/order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { Payment } from '../payments/payment.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem) private orderItemsRepo: Repository<OrderItem>,
    @InjectRepository(Payment) private paymentsRepo: Repository<Payment>,
  ) {}

  private revenueCondition = `
    order.status = :completed
    AND payment.status = :paid
  `;

  async getOverview() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayRevenue, weekRevenue, monthRevenue, pendingOrders, orderStats] =
      await Promise.all([
        this.getRevenueSince(todayStart),
        this.getRevenueSince(weekStart),
        this.getRevenueSince(monthStart),
        this.ordersRepo.count({ where: { status: OrderStatus.PENDING } }),
        this.getOrderCounts(),
      ]);

    const averageOrderValue =
      orderStats.completedOrders > 0
        ? Math.round(orderStats.completedRevenue / orderStats.completedOrders)
        : 0;

    const todayOrders = await this.ordersRepo.count({
      where: { createdAt: MoreThanOrEqual(todayStart) },
    });

    return {
      todayRevenue,
      todayOrders,
      pendingOrders,
      averageOrderValue,
      weekRevenue,
      monthRevenue,
      totalOrders: orderStats.totalOrders,
      completedOrders: orderStats.completedOrders,
      cancelledOrders: orderStats.cancelledOrders,
    };
  }

  async getRevenue(fromDate?: string, toDate?: string) {
    const qb = this.ordersRepo
      .createQueryBuilder('order')
      .innerJoin('order.payment', 'payment')
      .select("DATE(order.createdAt)", 'date')
      .addSelect('SUM(order.totalAmount)', 'revenue')
      .addSelect('COUNT(order.id)', 'orders')
      .where(this.revenueCondition, {
        completed: OrderStatus.COMPLETED,
        paid: PaymentStatus.PAID,
      })
      .groupBy("DATE(order.createdAt)")
      .orderBy('date', 'ASC');

    if (fromDate) qb.andWhere('order.createdAt >= :from', { from: fromDate });
    if (toDate) qb.andWhere('order.createdAt <= :to', { to: `${toDate}T23:59:59` });

    const rows = await qb.getRawMany();
    return rows.map((r) => ({
      date: r.date,
      revenue: Number(r.revenue),
      orders: Number(r.orders),
    }));
  }

  async getTopItems(limit = 10) {
    const rows = await this.orderItemsRepo
      .createQueryBuilder('oi')
      .innerJoin('oi.order', 'order')
      .innerJoin('order.payment', 'payment')
      .select('oi.menuItemId', 'menuItemId')
      .addSelect('oi.name', 'name')
      .addSelect('SUM(oi.quantity)', 'totalQuantity')
      .addSelect('SUM(oi.totalPrice)', 'totalRevenue')
      .where('order.status = :completed', { completed: OrderStatus.COMPLETED })
      .andWhere('payment.status = :paid', { paid: PaymentStatus.PAID })
      .groupBy('oi.menuItemId')
      .addGroupBy('oi.name')
      .orderBy('"totalQuantity"', 'DESC')
      .limit(limit)
      .getRawMany();

    return rows.map((r) => ({
      menuItemId: r.menuItemId,
      name: r.name,
      totalQuantity: Number(r.totalQuantity),
      totalRevenue: Number(r.totalRevenue),
    }));
  }

  async getPaymentMethodStats() {
    const rows = await this.paymentsRepo
      .createQueryBuilder('payment')
      .innerJoin('payment.order', 'order')
      .select('payment.method', 'method')
      .addSelect('COUNT(payment.id)', 'count')
      .addSelect('SUM(payment.amount)', 'revenue')
      .where('order.status = :completed', { completed: OrderStatus.COMPLETED })
      .andWhere('payment.status = :paid', { paid: PaymentStatus.PAID })
      .groupBy('payment.method')
      .getRawMany();

    return rows.map((r) => ({
      method: r.method as PaymentMethod,
      count: Number(r.count),
      revenue: Number(r.revenue),
    }));
  }

  private async getRevenueSince(since: Date) {
    const result = await this.ordersRepo
      .createQueryBuilder('order')
      .innerJoin('order.payment', 'payment')
      .select('COALESCE(SUM(order.totalAmount), 0)', 'total')
      .where(this.revenueCondition, {
        completed: OrderStatus.COMPLETED,
        paid: PaymentStatus.PAID,
      })
      .andWhere('order.createdAt >= :since', { since })
      .getRawOne();
    return Number(result?.total || 0);
  }

  private async getOrderCounts() {
    const totalOrders = await this.ordersRepo.count();
    const completedOrders = await this.ordersRepo.count({
      where: { status: OrderStatus.COMPLETED },
    });
    const cancelledOrders = await this.ordersRepo.count({
      where: { status: OrderStatus.CANCELLED },
    });

    const completedRevenueResult = await this.ordersRepo
      .createQueryBuilder('order')
      .innerJoin('order.payment', 'payment')
      .select('COALESCE(SUM(order.totalAmount), 0)', 'total')
      .where(this.revenueCondition, {
        completed: OrderStatus.COMPLETED,
        paid: PaymentStatus.PAID,
      })
      .getRawOne();

    return {
      totalOrders,
      completedOrders,
      cancelledOrders,
      completedRevenue: Number(completedRevenueResult?.total || 0),
    };
  }
}
