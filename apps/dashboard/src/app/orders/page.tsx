import { Suspense } from 'react';
import OrdersContent from './orders-content';

export default function OrdersPage() {
  return (
    <Suspense fallback={<div>در حال بارگذاری سفارش‌ها...</div>}>
      <OrdersContent />
    </Suspense>
  );
}
