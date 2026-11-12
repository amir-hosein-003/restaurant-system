import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { PaymentMethod, PaymentStatus, OrderStatus } from '@restaurant/types';
import { Payment } from './payment.entity';
import { Order } from '../orders/order.entity';
import { ZarinpalProvider } from './providers/zarinpal.provider';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment) private paymentsRepo: Repository<Payment>,
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    private dataSource: DataSource,
    private paymentProvider: ZarinpalProvider,
  ) {}

  // async initiateOnlinePayment(orderId: string) {
  //   return this.dataSource.transaction(async (manager) => {
  //     const order = await manager
  //       .createQueryBuilder(Order, 'order')
  //       .setLock('pessimistic_write', undefined, ['order'])
  //       .leftJoinAndSelect('order.payment', 'payment')
  //       .where({ id: orderId })
  //       .getOne();

  //     if (!order) throw new NotFoundException('سفارش یافت نشد');
  //     if (!order.payment || order.payment.method !== PaymentMethod.ONLINE) {
  //       throw new BadRequestException('این سفارش پرداخت آنلاین ندارد');
  //     }

  //     // Check if payment was already processed
  //     if (order.payment.status !== PaymentStatus.PENDING) {
  //       throw new BadRequestException('پرداخت قبلاً انجام شده است');
  //     }

  //     const result = await this.paymentProvider.initiatePayment(
  //       Number(order.totalAmount),
  //       order.id,
  //       `سفارش #${order.orderNumber}`,
  //     );

  //     if (result.authority) {
  //       order.payment.authority = result.authority;
  //       await manager.save(order.payment);
  //     }

  //     return { paymentUrl: result.paymentUrl, authority: result.authority };
  //   });
  // }

  // async initiateOnlinePayment(orderId: string) {
  //   return this.dataSource.transaction(async (manager) => {
  //     // Lock only the order row
  //     const order = await manager
  //       .createQueryBuilder(Order, 'order')
  //       .setLock('pessimistic_write')
  //       .where('order.id = :orderId', { orderId })
  //       .getOne();

  //     if (!order) {
  //       throw new NotFoundException('سفارش یافت نشد');
  //     }

  //     // Fetch payment separately (without LEFT JOIN)
  //     const payment = await manager.findOne(Payment, {
  //       where: { orderId },
  //     });

  //     if (!payment || payment.method !== PaymentMethod.ONLINE) {
  //       throw new BadRequestException('این سفارش پرداخت آنلاین ندارد');
  //     }

  //     if (payment.status !== PaymentStatus.PENDING) {
  //       throw new BadRequestException('پرداخت قبلاً انجام شده است');
  //     }

  //     const result = await this.paymentProvider.initiatePayment(
  //       Number(order.totalAmount),
  //       order.id,
  //       `سفارش #${order.orderNumber}`,
  //     );

  //     if (result.authority) {
  //       payment.authority = result.authority;
  //       await manager.save(payment);
  //     }

  //     return {
  //       paymentUrl: result.paymentUrl,
  //       authority: result.authority,
  //     };
  //   });
  // }

  async initiateOnlinePayment(orderId: string) {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager
        .createQueryBuilder(Order, 'o')
        .setLock('pessimistic_write', undefined, ['o'])
        .leftJoinAndSelect('o.payment', 'payment')
        .where('o.id = :orderId', { orderId })
        .getOne();

      if (!order) {
        throw new NotFoundException('سفارش یافت نشد');
      }

      if (!order.payment || order.payment.method !== PaymentMethod.ONLINE) {
        throw new BadRequestException('این سفارش پرداخت آنلاین ندارد');
      }

      if (order.payment.status !== PaymentStatus.PENDING) {
        throw new BadRequestException('پرداخت قبلاً انجام شده است');
      }

      const result = await this.paymentProvider.initiatePayment(
        Number(order.totalAmount),
        order.id,
        `سفارش #${order.orderNumber}`,
      );

      if (result.authority) {
        order.payment.authority = result.authority;
        await manager.save(order.payment);
      }

      return {
        paymentUrl: result.paymentUrl,
        authority: result.authority,
      };
    });
  }

  /**
   * Verifies online payment with idempotency protection.
   * Uses conditional updates to prevent duplicate processing.
   */
  async verifyOnlinePayment(orderId: string, authority: string, status: string) {
    return this.dataSource.transaction(async (manager) => {
      // Lock the payment record for update to prevent concurrent modifications
      // const payment = await manager
      //   .createQueryBuilder(Payment, 'payment')
      //   .setLock('pessimistic_write', undefined, ['order'])
      //   .leftJoinAndSelect('payment.order', 'order')
      //   .where({ orderId })
      //   .getOne();

      const payment = await manager
        .createQueryBuilder(Payment, 'payment')
        .setLock('pessimistic_write', undefined, ['payment'])
        .leftJoinAndSelect('payment.order', 'order')
        .where({ orderId })
        .getOne();

      if (!payment) {
        throw new BadRequestException('پرداختی برای این سفارش یافت نشد');
      }

      // Check for duplicate verification attempt
      if (payment.status === PaymentStatus.PAID) {
        // Already paid - return success without doing anything
        return {
          success: true,
          refId: payment.refId,
          orderNumber: payment.order.orderNumber,
        };
      }

      if (payment.status === PaymentStatus.FAILED) {
        throw new BadRequestException('پرداخت قبلاً ناموفق بوده است');
      }

      // Only proceed with verification if still pending
      if (status !== 'OK') {
        payment.status = PaymentStatus.FAILED;
        await manager.save(payment);
        return { success: false, message: 'پرداخت لغو شد' };
      }

      // Verify with payment provider
      const result = await this.paymentProvider.verifyPayment(authority, Number(payment.amount));

      this.logger.debug({
        paymentStatus: payment.status,
        orderStatus: payment.order.status,
        orderId: payment.order.id,
        paymentId: payment.id,
      });

      if (result.success) {
        // Use conditional update for idempotency
        // const updateResult = await manager
        //   .createQueryBuilder()
        //   .update(Payment)
        //   .set({ status: PaymentStatus.PAID })
        //   .where('id = :id AND status = :currentStatus', {
        //     id: payment.id,
        //     currentStatus: PaymentStatus.PENDING,
        //   })
        //   .execute();

        const updateResult = await manager
          .createQueryBuilder()
          .update(Payment)
          .set({
            status: PaymentStatus.PAID,
            authority,
            refId: result.refId ?? null,
          })
          .where('id = :id AND status = :currentStatus', {
            id: payment.id,
            currentStatus: PaymentStatus.PENDING,
          })
          .execute();

        this.logger.debug({
          orderUpdateAffected: updateResult.affected,
          orderId: payment.order.id,
        });

        if (!updateResult.affected) {
          // Another request processed this payment
          const updatedPayment = await manager.findOne(Payment, { where: { id: payment.id } });
          if (updatedPayment?.status === PaymentStatus.PAID) {
            return {
              success: true,
              refId: updatedPayment.refId,
              orderNumber: payment.order.orderNumber,
            };
          }
          throw new BadRequestException('پرداخت تأیید نشد');
        }

        // if (result.refId) {
        //   payment.refId = result.refId;
        //   await manager.save(payment);
        // }
        // payment.authority = authority;

        // Confirm order if still pending
        if (payment.order.status === OrderStatus.PENDING) {
          const orderUpdateResult = await manager
            .createQueryBuilder()
            .update(Order)
            .set({ status: OrderStatus.CONFIRMED })
            .where('id = :id AND status = :currentStatus', {
              id: payment.order.id,
              currentStatus: OrderStatus.PENDING,
            })
            .execute();

          if (orderUpdateResult.affected) {
            this.logger.log(
              `Order ${payment.order.orderNumber} confirmed after successful payment`,
            );
          }
        }
        this.logger.log(`Payment verified. Order: ${payment.order.id}, RefId: ${result.refId}`);
        return { success: true, refId: result.refId, orderNumber: payment.order.orderNumber };
      }
      this.logger.debug({
        authority,
        resultSuccess: result.success,
        resultRefId: result.refId,
        resultMessage: result.message,
      });

      payment.status = PaymentStatus.FAILED;
      await manager.save(payment);
      return { success: false, message: result.message || 'تأیید پرداخت ناموفق بود' };
    });
  }

  /**
   * Confirms POS payment with idempotency protection.
   * Uses conditional updates to prevent duplicate confirmation.
   */
  async confirmPosPayment(orderId: string) {
    return this.dataSource.transaction(async (manager) => {
      const payment = await manager
        .createQueryBuilder(Payment, 'payment')
        .setLock('pessimistic_write')
        .leftJoinAndSelect('payment.order', 'order')
        .where({ orderId })
        .getOne();

      if (!payment) {
        throw new NotFoundException('سفارش یافت نشد');
      }

      if (payment.method !== PaymentMethod.POS) {
        throw new BadRequestException('این سفارش پرداخت کارت‌خوان ندارد');
      }

      // Conditional update - only change if still pending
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
        if (payment.status === PaymentStatus.PAID) {
          throw new BadRequestException('پرداخت قبلاً تأیید شده است');
        }
        // Payment status was already changed (failed/cancelled)
        throw new BadRequestException('پرداخت تأیید نشد');
      }

      // Conditional order status update
      if (payment.order.status === OrderStatus.PENDING) {
        const orderUpdateResult = await manager
          .createQueryBuilder()
          .update(Order)
          .set({ status: OrderStatus.CONFIRMED })
          .where('id = :id AND status = :currentStatus', {
            id: payment.order.id,
            currentStatus: OrderStatus.PENDING,
          })
          .execute();

        if (orderUpdateResult.affected) {
          this.logger.log(`Order ${payment.order.orderNumber} confirmed after POS payment`);
        }
      }

      // Refresh and return
      const updatedPayment = await manager.findOne(Payment, {
        where: { id: payment.id },
        relations: ['order'],
      });

      if (updatedPayment && updatedPayment.order) {
        return {
          success: true,
          paymentStatus: updatedPayment.status,
          orderNumber: updatedPayment.order.orderNumber,
        };
      }

      return this.findOne(orderId);
    });
  }

  async findOne(orderId: string) {
    const payment = await this.paymentsRepo.findOne({
      where: { orderId },
      relations: ['order'],
    });
    if (!payment) throw new NotFoundException('پرداخت یافت نشد');

    return {
      id: payment.id,
      orderId: payment.orderId,
      method: payment.method,
      status: payment.status,
      amount: Number(payment.amount),
      authority: payment.authority,
      refId: payment.refId,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  }
}
