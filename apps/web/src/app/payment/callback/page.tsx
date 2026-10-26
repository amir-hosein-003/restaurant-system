'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@restaurant/ui';
import { apiFetch } from '@/lib/api-client';
import { CheckCircle, XCircle } from 'lucide-react';
import { useTableStore } from '@/store/table-store';
import { useOrderStore } from '@/store/order-store';

function PaymentCallbackContent() {
  const searchParams = useSearchParams();

  const orderId = searchParams.get('orderId');
  const authority = searchParams.get('Authority');
  const paymentStatus = searchParams.get('Status');

  const [status, setStatus] = useState<'loading' | 'success' | 'failed'>('loading');

  const hasInvalidParams = !orderId || !authority;

  const tableCode = useTableStore((s) => s.tableCode);
  const { orderNumber, setOrderNumber } = useOrderStore();

  const url = tableCode === null ? '/' : `/?desk=${tableCode}`;

  useEffect(() => {
    if (hasInvalidParams) {
      return;
    }

    apiFetch<{ success: boolean; orderNumber?: number }>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify({
        orderId,
        authority,
        status: paymentStatus,
      }),
    })
      .then((result) => {
        if (result.success) {
          setStatus('success');
          setOrderNumber(result.orderNumber ?? null);
        } else {
          setStatus('failed');
        }
      })
      .catch(() => setStatus('failed'));
  }, [authority, hasInvalidParams, orderId, paymentStatus, setOrderNumber]);

  if (hasInvalidParams) {
    return (
      <div className="py-16 text-center">
        <XCircle className="mx-auto mb-4 h-16 w-16 text-destructive" />
        <h1 className="mb-2 text-2xl font-bold">پرداخت ناموفق</h1>
        <p className="mb-6 text-muted-foreground">اطلاعات بازگشت پرداخت معتبر نیست.</p>
        <Button asChild>
          <Link href={url}>بازگشت به منو</Link>
        </Button>
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground">در حال تأیید پرداخت...</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="py-16 text-center">
        <CheckCircle className="mx-auto mb-4 h-16 w-16 text-green-600" />
        <h1 className="mb-2 text-2xl font-bold">پرداخت موفق</h1>

        {orderNumber && <p className="mb-6 text-muted-foreground">شماره سفارش: #{orderNumber}</p>}

        <Button asChild>
          <Link href={url}>بازگشت به منو</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="py-16 text-center">
      <XCircle className="mx-auto mb-4 h-16 w-16 text-destructive" />
      <h1 className="mb-2 text-2xl font-bold">پرداخت ناموفق</h1>
      <p className="mb-6 text-muted-foreground">پرداخت انجام نشد. لطفاً دوباره تلاش کنید.</p>
      <Button asChild>
        <Link href={url}>بازگشت به منو</Link>
      </Button>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center">در حال بارگذاری...</div>}>
      <PaymentCallbackContent />
    </Suspense>
  );
}
