'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useQueryState } from 'nuqs';
import Link from 'next/link';
import { authFetch } from '@/lib/api-client';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Badge,
  Button,
  Input,
  Skeleton,
  formatPrice,
  formatDate,
  Card,
  CardContent,
} from '@restaurant/ui';
import {
  ORDER_STATUS_LABELS,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PaymentMethod,
  type Order,
  type PaginatedResponse,
} from '@restaurant/types';

export default function OrdersContent() {
  const queryClient = useQueryClient();
  const [page, setPage] = useQueryState('page', { defaultValue: '1' });
  const [status, setStatus] = useQueryState('status');
  const [search, setSearch] = useQueryState('search');
  const [searchInput, setSearchInput] = useState(search || '');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['orders', page, status, search],
    queryFn: () => {
      const params = new URLSearchParams({ page, limit: '20' });
      if (status) params.set('status', status);
      if (search) params.set('search', search);
      return authFetch<PaginatedResponse<Order>>(`/orders?${params}`);
    },
    retry: false,
  });

  const confirmPosMutation = useMutation({
    mutationFn: (id: string) => authFetch(`/orders/${id}/confirm-pos-payment`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });

  const handleRetry = () => {
    refetch();
  };

  return (
    <div>
      {/* Error Banner */}
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <div className="flex items-center justify-between">
            <span>خطا در بارگذاری سفارش‌ها</span>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              تلاش مجدد
            </Button>
          </div>
        </div>
      )}

      <Card>
        <CardContent className="p-4 pt-6">
          <div className="mb-6 flex flex-wrap gap-3">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput || null);
                setPage('1');
              }}
            >
              <Input
                placeholder="جستجو..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-64"
              />
              <Button type="submit" variant="secondary" className="h-12">
                جستجو
              </Button>
            </form>
            <Select
              value={status || ''}
              onValueChange={(value) => {
                setStatus(value || null);
                setPage('1');
              }}
            >
              <SelectTrigger className="min-h-12 w-full max-w-48 bg-background">
                <SelectValue placeholder="انتخاب وضعیت">
                  {ORDER_STATUS_LABELS[status as OrderStatus] ?? 'همه وضعیت‌ها'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="">همه وضعیت‌ها</SelectItem>
                  {Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted">
                <tr>
                  <th className="p-3 text-right font-medium">شماره</th>
                  <th className="p-3 text-right font-medium">میز</th>
                  <th className="p-3 text-right font-medium">مبلغ</th>
                  <th className="p-3 text-right font-medium">پرداخت</th>
                  <th className="p-3 text-right font-medium">وضعیت</th>
                  <th className="p-3 text-right font-medium">تاریخ</th>
                  <th className="p-3 text-right font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b">
                      <td colSpan={7} className="p-3">
                        <Skeleton className="h-6 w-full" />
                      </td>
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      خطایی در بارگذاری سفارش‌ها رخ داده است
                    </td>
                  </tr>
                ) : data?.data.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      هنوز سفارشی ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  data?.data.map((order) => (
                    <tr key={order.id} className="border-b even:bg-muted hover:bg-muted">
                      <td className="p-3 font-medium">#{order.orderNumber}</td>
                      <td className="p-3">{order.table?.code ? `#${order.table.code}` : '—'}</td>
                      <td className="p-3">{formatPrice(order.totalAmount)}</td>
                      <td className="p-3">
                        <div className="flex flex-col gap-1">
                          <span>
                            {order.payment ? PAYMENT_METHOD_LABELS[order.payment.method] : '—'}
                          </span>
                          {order.payment && (
                            <Badge variant="outline" className="w-fit text-xs">
                              {PAYMENT_STATUS_LABELS[order.payment.status]}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge>{ORDER_STATUS_LABELS[order.status]}</Badge>
                      </td>
                      <td className="p-3 text-muted-foreground">{formatDate(order.createdAt)}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/orders/${order.id}`}>جزئیات</Link>
                          </Button>
                          {order.payment?.method === PaymentMethod.POS &&
                            order.payment.status === 'PENDING' && (
                              <Button size="sm" onClick={() => confirmPosMutation.mutate(order.id)}>
                                تأیید پرداخت
                              </Button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {data && data.meta.totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={Number(page) <= 1}
            onClick={() => setPage(String(Number(page) - 1))}
          >
            قبلی
          </Button>
          <span className="flex items-center px-3 text-sm">
            صفحه {page} از {data.meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={Number(page) >= data.meta.totalPages}
            onClick={() => setPage(String(Number(page) + 1))}
          >
            بعدی
          </Button>
        </div>
      )}
    </div>
  );
}
