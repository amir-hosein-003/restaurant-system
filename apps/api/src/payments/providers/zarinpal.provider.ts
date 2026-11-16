import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PaymentProvider,
  PaymentInitResult,
  PaymentVerifyResult,
} from './payment-provider.interface';
import { randomBytes } from 'crypto';

/**
 * Zarinpal-compatible payment provider abstraction.
 * In sandbox mode without merchant ID, returns a mock payment flow for development.
 */
@Injectable()
export class ZarinpalProvider extends PaymentProvider {
  private readonly logger = new Logger(ZarinpalProvider.name);

  constructor(private config: ConfigService) {
    super();
  }

  async initiatePayment(
    amount: number,
    orderId: string,
    description: string,
  ): Promise<PaymentInitResult> {
    const merchantId = this.config.get<string>('PAYMENT_MERCHANT_ID');
    const callbackUrl = this.config.get<string>('PAYMENT_CALLBACK_URL');
    const sandbox = this.config.get('PAYMENT_SANDBOX') === 'true';
    const amountInRial = Math.round(amount * 10);

    if (!merchantId) {
      const authority = `MOCK-${randomBytes(8).toString('hex')}`;
      this.logger.warn(`Mock payment initiated for order ${orderId}`);
      const webUrl = this.config.get('WEB_URL', 'http://localhost:3000');
      return {
        authority,
        paymentUrl: `${webUrl}/payment/callback?Authority=${authority}&Status=OK&orderId=${orderId}`,
      };
    }

    const baseUrl = sandbox
      ? 'https://sandbox.zarinpal.com/pg/v4/payment'
      : 'https://api.zarinpal.com/pg/v4/payment';

    try {
      const response = await fetch(`${baseUrl}/request.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: amountInRial,
          callback_url: `${callbackUrl}?orderId=${orderId}`,
          description,
        }),
      });
      const data = await response.json();

      if (data.data?.code === 100) {
        const gateway = sandbox
          ? 'https://sandbox.zarinpal.com/pg/StartPay/'
          : 'https://www.zarinpal.com/pg/StartPay/';
        return {
          authority: data.data.authority,
          paymentUrl: `${gateway}${data.data.authority}`,
        };
      }

      throw new Error(data.errors?.message || 'Payment initiation failed');
    } catch (error) {
      this.logger.error('Payment initiation failed', error);
      throw error;
    }
  }

  async verifyPayment(authority: string, amount: number): Promise<PaymentVerifyResult> {
    if (authority.startsWith('MOCK-')) {
      return { success: true, refId: authority.replace('MOCK-', '') };
    }

    const merchantId = this.config.get<string>('PAYMENT_MERCHANT_ID');
    const sandbox = this.config.get('PAYMENT_SANDBOX') === 'true';
    const baseUrl = sandbox
      ? 'https://sandbox.zarinpal.com/pg/v4/payment'
      : 'https://api.zarinpal.com/pg/v4/payment';

    const amountInRial = Math.round(amount * 10);

    const response = await fetch(`${baseUrl}/verify.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant_id: merchantId,
        amount: amountInRial,
        authority,
      }),
    });
    const data = await response.json();

    if (data.data?.code === 100 || data.data?.code === 101) {
      return { success: true, refId: String(data.data.ref_id) };
    }

    return { success: false, message: data.errors?.message || 'تأیید پرداخت ناموفق بود' };
  }
}
