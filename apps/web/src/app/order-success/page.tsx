'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { Button } from '@restaurant/ui';
import { CheckCircle } from 'lucide-react';
import { useOrderStore } from '@/store/order-store';
import { useTableStore } from '@/store/table-store';

function SuccessContent() {
  const orderNumber = useOrderStore((s) => s.orderNumber);
  const tableCode = useTableStore((s) => s.tableCode);
  const url = tableCode === null ? '/' : `/?desk=${tableCode}`;

  return (
    <div className="container mx-auto px-4 py-16 text-center">
      <CheckCircle className="mx-auto mb-4 h-16 w-16 text-green-600" />
      <h1 className="mb-2 text-2xl font-bold">سفارش ثبت شد</h1>
      {orderNumber && <p className="mb-2 text-lg">شماره سفارش: #{orderNumber}</p>}
      <p className="mb-6 text-muted-foreground">
        سفارش شما ثبت شد. پرداخت در محل با کارت‌خوان انجام خواهد شد.
      </p>
      <Button asChild>
        <Link href={url}>بازگشت به منو</Link>
      </Button>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense>
      <SuccessContent />
    </Suspense>
  );
}
