import { Controller, Post, Body, Query } from '@nestjs/common';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('initiate')
  initiate(@Body('orderId') orderId: string) {
    return this.paymentsService.initiateOnlinePayment(orderId);
  }

  @Post('verify')
  verify(
    @Body('orderId') orderId: string,
    @Body('authority') authority: string,
    @Query('Status') status?: string,
    @Body('status') bodyStatus?: string,
  ) {
    return this.paymentsService.verifyOnlinePayment(
      orderId,
      authority,
      status || bodyStatus || 'OK',
    );
  }
}
