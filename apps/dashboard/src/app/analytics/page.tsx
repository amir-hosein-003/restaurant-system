'use client';

import RevenueChart from '@/components/analytics/RevenueChart';
import TopItemsChart from '@/components/analytics/TopItemsChart';
import OrdersChart from '@/components/analytics/OrdersChart';
import PaymentStatsChart from '@/components/analytics/PaymentStatsChart';

export default function AnalyticsPage() {
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-2">
        {/* revenue */}
        <RevenueChart />

        {/* top items */}
        <TopItemsChart />

        {/* orders */}
        <OrdersChart />

        {/* payment stats */}
        <PaymentStatsChart />
      </div>
    </div>
  );
}
