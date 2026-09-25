'use client';

import { useQuery } from '@tanstack/react-query';
import { authFetch } from '@/lib/api-client';
import { Card, CardContent, CardHeader, CardTitle, Skeleton, formatPrice, formatNumber } from '@restaurant/ui';
import type { AnalyticsOverview } from '@restaurant/types';
import { DollarSign, ShoppingBag, Clock, TrendingUp } from 'lucide-react';

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => authFetch<AnalyticsOverview>('/analytics/overview'),
  });

  const cards = [
    { title: 'درآمد امروز', value: data ? formatPrice(data.todayRevenue) : '—', icon: DollarSign },
    { title: 'سفارش‌های امروز', value: data ? formatNumber(data.todayOrders) : '—', icon: ShoppingBag },
    { title: 'سفارش‌های در انتظار', value: data ? formatNumber(data.pendingOrders) : '—', icon: Clock },
    { title: 'میانگین مبلغ سفارش', value: data ? formatPrice(data.averageOrderValue) : '—', icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen">
      <h1 className="mb-6 text-2xl font-bold">داشبورد</h1>

      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          خطا در بارگذاری اطلاعات
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ title, value, icon: Icon }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
              <Icon className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-8 w-24" /> : <p className="text-2xl font-bold">{value}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {data && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">درآمد ۷ روز اخیر</p>
              <p className="text-xl font-bold">{formatPrice(data.weekRevenue)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">درآمد این ماه</p>
              <p className="text-xl font-bold">{formatPrice(data.monthRevenue)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">سفارش‌های تکمیل شده</p>
              <p className="text-xl font-bold">{formatNumber(data.completedOrders)}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
