'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { authFetch } from '@/lib/api-client';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
  formatPrice,
  formatDate,
} from '@restaurant/ui';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TRANSITIONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PaymentMethod,
  type Order,
} from '@restaurant/types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => authFetch<Order>(`/orders/${id}`),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) =>
      authFetch(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const confirmPosMutation = useMutation({
    mutationFn: () => authFetch(`/orders/${id}/confirm-pos-payment`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (!order) return <p>سفارش یافت نشد.</p>;

  const nextStatuses = ORDER_STATUS_TRANSITIONS[order.status] || [];

  return (
    <div>
      <div className="flex flex-row items-center justify-end">
        <Button className="mb-4" onClick={() => router.back()}>
          بازگشت ←
        </Button>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>سفارش #{order.orderNumber}</CardTitle>
            <Badge>{ORDER_STATUS_LABELS[order.status]}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {order.customerName && (
            <p>
              <span className="text-muted-foreground">نام:</span> {order.customerName}
            </p>
          )}
          {order.customerPhone && (
            <p>
              <span className="text-muted-foreground">تماس:</span> {order.customerPhone}
            </p>
          )}
          {order.customerNote && (
            <p>
              <span className="text-muted-foreground">توضیحات:</span> {order.customerNote}
            </p>
          )}
          {order.table ? (
            <p>
              <span className="text-muted-foreground">میز:</span>{' '}
              {order.table.name || `میز ${order.table.code}`} ({order.table.code})
            </p>
          ) : (
            <p>
              <span className="text-muted-foreground">میز:</span> —
            </p>
          )}

          <div className="border-t pt-4">
            <h3 className="mb-2 font-semibold">اقلام سفارش</h3>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between py-2 text-sm">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatPrice(item.totalPrice)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t pt-2 font-bold">
              <span>مجموع</span>
              <span className="text-primary">{formatPrice(order.totalAmount)}</span>
            </div>
          </div>

          {order.payment && (
            <div className="border-t pt-4 text-sm">
              <p>روش پرداخت: {PAYMENT_METHOD_LABELS[order.payment.method]}</p>
              <p>وضعیت پرداخت: {PAYMENT_STATUS_LABELS[order.payment.status]}</p>
            </div>
          )}

          <div className="border-t pt-4 text-sm text-muted-foreground">
            <p>تاریخ ثبت: {formatDate(order.createdAt)}</p>
            <p>آخرین بروزرسانی: {formatDate(order.updatedAt)}</p>
          </div>

          <div className="flex flex-wrap gap-2 border-t pt-4">
            {nextStatuses.map((s) => (
              <Button
                key={s}
                variant={s === 'CANCELLED' ? 'destructive' : 'default'}
                size="sm"
                onClick={() => statusMutation.mutate(s)}
                disabled={statusMutation.isPending}
              >
                {ORDER_STATUS_LABELS[s]}
              </Button>
            ))}
            {order.payment?.method === PaymentMethod.POS && order.payment.status === 'PENDING' && (
              <Button size="sm" variant="secondary" onClick={() => confirmPosMutation.mutate()}>
                تأیید پرداخت کارت‌خوان
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
