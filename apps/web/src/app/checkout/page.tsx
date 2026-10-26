'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Button, formatPrice, Input, Label, Textarea, Card, CardContent } from '@restaurant/ui';
import { PaymentMethod } from '@restaurant/types';
import { useCartStore } from '@/store/cart-store';
import { useTableStore } from '@/store/table-store';
import { apiFetch } from '@/lib/api-client';
import type { Order, RestaurantSettings } from '@restaurant/types';
import { useOrderStore } from '@/store/order-store';

const checkoutSchema = z.object({
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  customerNote: z.string().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCartStore();
  const tableCode = useTableStore((state) => state.tableCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setOrderNumber } = useOrderStore();
  const url = tableCode === null ? '/' : `/?desk=${tableCode}`;

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiFetch<RestaurantSettings>('/settings'),
  });

  const { register, handleSubmit, watch } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { paymentMethod: PaymentMethod.ONLINE },
  });

  const paymentMethod = watch('paymentMethod');

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">سبد خرید خالی است.</p>
        <Button asChild>
          <Link href={url}>بازگشت به منو</Link>
        </Button>
      </div>
    );
  }

  if (settings && !settings.orderingEnabled) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-lg text-muted-foreground">سفارش‌گیری در حال حاضر غیرفعال است.</p>
      </div>
    );
  }

  const onSubmit = async (data: CheckoutForm) => {
    setLoading(true);
    setError('');
    try {
      const order = await apiFetch<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ menuItemId: i.menuItem.id, quantity: i.quantity })),
          paymentMethod: data.paymentMethod,
          tableCode: tableCode || undefined,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerNote: data.customerNote,
        }),
      });

      clearCart();

      if (data.paymentMethod === PaymentMethod.ONLINE) {
        const payment = await apiFetch<{ paymentUrl: string }>('/payments/initiate', {
          method: 'POST',
          body: JSON.stringify({ orderId: order.id }),
        });
        window.location.href = payment.paymentUrl;
        setOrderNumber(order.orderNumber);
      } else {
        router.push(`/order-success`);
        setOrderNumber(order.orderNumber);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت سفارش');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto max-w-lg px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold">تسویه حساب</h1>

      <Card className="mb-6">
        <CardContent className="space-y-3 p-4">
          {items.map(({ menuItem, quantity }) => (
            <div key={menuItem.id} className="flex justify-between text-sm">
              <span>
                {menuItem.name} × {quantity}
              </span>
              <span>{formatPrice(menuItem.price * quantity)}</span>
            </div>
          ))}
          <div className="border-t pt-3 flex justify-between font-bold">
            <span>مجموع</span>
            <span className="text-primary">{formatPrice(subtotal())}</span>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="customerName">نام (اختیاری)</Label>
          <Input id="customerName" {...register('customerName')} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="customerPhone">شماره تماس (اختیاری)</Label>
          <Input id="customerPhone" {...register('customerPhone')} className="mt-1" dir="ltr" />
        </div>
        <div>
          <Label htmlFor="customerNote">توضیحات (اختیاری)</Label>
          <Textarea id="customerNote" {...register('customerNote')} className="mt-1" />
        </div>

        <div className="space-y-2">
          <Label>روش پرداخت</Label>
          {settings?.onlinePaymentEnabled && (
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <input
                type="radio"
                value={PaymentMethod.ONLINE}
                {...register('paymentMethod')}
                className="accent-primary"
              />
              <span>پرداخت آنلاین</span>
            </label>
          )}
          {settings?.posPaymentEnabled && (
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <input
                type="radio"
                value={PaymentMethod.POS}
                {...register('paymentMethod')}
                className="accent-primary"
              />
              <span>پرداخت با دستگاه کارت‌خوان</span>
            </label>
          )}
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" className="w-full" disabled={loading}>
          {loading
            ? 'در حال ثبت...'
            : paymentMethod === PaymentMethod.ONLINE
              ? 'پرداخت و ثبت سفارش'
              : 'ثبت سفارش'}
        </Button>
      </form>
    </div>
  );
}
