import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { UserRole } from '@restaurant/types';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards/auth.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('overview')
  overview() {
    return this.analyticsService.getOverview();
  }

  @Get('revenue')
  revenue(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analyticsService.getRevenue(from, to);
  }

  @Get('top-items')
  topItems(@Query('limit') limit?: string) {
    return this.analyticsService.getTopItems(limit ? parseInt(limit, 10) : 10);
  }

  @Get('payment-methods')
  paymentMethods() {
    return this.analyticsService.getPaymentMethodStats();
  }
}
