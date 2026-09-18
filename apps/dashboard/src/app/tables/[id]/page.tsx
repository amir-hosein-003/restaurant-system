'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { authFetch } from '@/lib/api-client';
import { Badge, Button, Card, CardContent, Skeleton, formatPrice } from '@restaurant/ui';
import type { RestaurantTable } from '@restaurant/types';

export default function TableDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: table, isLoading } = useQuery({
    queryKey: ['table', id],
    queryFn: () => authFetch<RestaurantTable>(`/tables/${id}`),
  });

  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (!table) return <p>میز یافت نشد.</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{table.name || `میز ${table.code}`}</h1>
          <p className="text-muted-foreground">کد عمومی: {table.code}</p>
        </div>
        <Badge variant={table.status === 'OCCUPIED' ? 'secondary' : 'outline'}>{table.status === 'OCCUPIED' ? 'اشغال' : 'خالی'}</Badge>
      </div>

      <Card>
        <CardContent className="space-y-3 p-4">
          <p>وضعیت فعال: {table.isActive ? 'فعال' : 'غیرفعال'}</p>
          <p>ثبت سفارش: {table.allowOrders ? 'مجاز' : 'غیرفعال'}</p>
          <p>تعداد سفارش‌ها: {table.orderCount ?? 0}</p>
          <div className="flex gap-2">
            <Button asChild variant="outline"><Link href={`/tables/${table.id}/qr`}>نمایش QR</Link></Button>
            <Button asChild variant="outline"><Link href="/tables">بازگشت</Link></Button>
          </div>
        </CardContent>
      </Card>

      {table.activeOrder && (
        <Card>
          <CardContent className="p-4">
            <h2 className="mb-3 text-lg font-bold">سفارش فعال</h2>
            <p>شماره سفارش: #{table.activeOrder.orderNumber}</p>
            <p>وضعیت: {table.activeOrder.status}</p>
            <p>مبلغ: {formatPrice(table.activeOrder.totalAmount)}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4">
          <h2 className="mb-3 text-lg font-bold">تاریخچه سفارش‌ها</h2>
          {table.activeOrder ? <p className="mb-2 text-sm text-muted-foreground">سفارش فعلی در بالا نمایش داده شد.</p> : <p className="mb-2 text-sm text-muted-foreground">هیچ سفارش فعلی وجود ندارد.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
