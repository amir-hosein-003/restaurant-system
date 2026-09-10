import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentMethod, PaymentStatus, OrderStatus } from '@restaurant/types';
import { Payment } from './payment.entity';
import { Order } from '../orders/order.entity';
import { ZarinpalProvider } from './providers/zarinpal.provider';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private paymentsRepo: Repository<Payment>,
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    private paymentProvider: ZarinpalProvider,
  ) {}

  async initiateOnlinePayment(orderId: string) {
    const order = await this.ordersRepo.findOne({
      where: { id: orderId },
      relations: ['payment'],
    });
    if (!order) throw new NotFoundException('سفارش یافت نشد');
    if (!order.payment || order.payment.method !== PaymentMethod.ONLINE) {
      throw new BadRequestException('این سفارش پرداخت آنلاین ندارد');
    }
    if (order.payment.status === PaymentStatus.PAID) {
      throw new BadRequestException('پرداخت قبلاً انجام شده است');
    }

    const result = await this.paymentProvider.initiatePayment(
      Number(order.totalAmount),
      order.id,
      `سفارش #${order.orderNumber}`,
    );

    if (result.authority) {
      order.payment.authority = result.authority;
      await this.paymentsRepo.save(order.payment);
    }

    return { paymentUrl: result.paymentUrl, authority: result.authority };
  }

  async verifyOnlinePayment(orderId: string, authority: string, status: string) {
    const order = await this.ordersRepo.findOne({
      where: { id: orderId },
      relations: ['payment'],
    });
    if (!order) throw new NotFoundException('سفارش یافت نشد');
    if (!order.payment) throw new BadRequestException('پرداختی برای این سفارش یافت نشد');

    if (status !== 'OK') {
      order.payment.status = PaymentStatus.FAILED;
      await this.paymentsRepo.save(order.payment);
      return { success: false, message: 'پرداخت لغو شد' };
    }

    const result = await this.paymentProvider.verifyPayment(
      authority,
      Number(order.totalAmount),
    );

    if (result.success) {
      order.payment.status = PaymentStatus.PAID;
      if (result.refId) {
        order.payment.refId = result.refId;
      }
      order.payment.authority = authority;
      await this.paymentsRepo.save(order.payment);

      if (order.status === OrderStatus.PENDING) {
        order.status = OrderStatus.CONFIRMED;
        await this.ordersRepo.save(order);
      }

      return { success: true, refId: result.refId, orderNumber: order.orderNumber };
    }

    order.payment.status = PaymentStatus.FAILED;
    await this.paymentsRepo.save(order.payment);
    return { success: false, message: result.message || 'تأیید پرداخت ناموفق بود' };
  }
}
