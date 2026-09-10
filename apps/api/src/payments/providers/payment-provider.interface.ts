export interface PaymentInitResult {
  paymentUrl?: string;
  authority?: string;
}

export interface PaymentVerifyResult {
  success: boolean;
  refId?: string;
  message?: string;
}

export abstract class PaymentProvider {
  abstract initiatePayment(
    amount: number,
    orderId: string,
    description: string,
  ): Promise<PaymentInitResult>;

  abstract verifyPayment(authority: string, amount: number): Promise<PaymentVerifyResult>;
}
