'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authFetch } from '@/lib/api-client';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
  formatPrice,
  formatNumber,
  Button,
} from '@restaurant/ui';
import type { AnalyticsOverview } from '@restaurant/types';
import { DollarSign, ShoppingBag, Clock, TrendingUp, RefreshCw } from 'lucide-react';
import OrdersBarChartPage from '@/components/analytics/OrdersBarChart';

export default function DashboardPage() {
  const [retryCount, setRetryCount] = useState(0);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['analytics-overview', retryCount],
    queryFn: () => authFetch<AnalyticsOverview>('/analytics/overview'),
    retry: false,
  });

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    refetch();
  };

  const cards = [
    { title: 'درآمد امروز', value: data ? formatPrice(data.todayRevenue) : '—', icon: DollarSign },
    {
      title: 'سفارش‌های امروز',
      value: data ? formatNumber(data.todayOrders) : '—',
      icon: ShoppingBag,
    },
    {
      title: 'سفارش‌های در انتظار',
      value: data ? formatNumber(data.pendingOrders) : '—',
      icon: Clock,
    },
    {
      title: 'میانگین مبلغ سفارش',
      value: data ? formatPrice(data.averageOrderValue) : '—',
      icon: TrendingUp,
    },
  ];

  return (
    <section className="min-h-screen">
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <div className="flex items-center justify-between">
            <span>خطا در بارگذاری اطلاعات</span>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCw className="mr-2 h-3 w-3" />
              تلاش مجدد
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ title, value, icon: Icon }) => (
          <Card key={title} className="bg-sidebar">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
              <Icon className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <p className="text-2xl font-bold">{value}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-8 gap-4 mt-6">
        <div className="col-span-1 md:col-span-6 min-h-36">
          <OrdersBarChartPage />
        </div>
        <div className="col-span-1 md:col-span-2 grid grid-rows-3 gap-4">
          <Card className="bg-sidebar">
            <CardHeader className="pb-6">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                درآمد ۷ روز اخیر
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : error ? (
                <span className="text-sm text-muted-foreground">—</span>
              ) : (
                <p className="text-xl font-bold">{formatPrice(data!.weekRevenue)}</p>
              )}
            </CardContent>
          </Card>
          <Card className="bg-sidebar">
            <CardHeader className="pb-6">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                درآمد این ماه
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : error ? (
                <span className="text-sm text-muted-foreground">—</span>
              ) : (
                <p className="text-xl font-bold">{formatPrice(data!.monthRevenue)}</p>
              )}
            </CardContent>
          </Card>
          <Card className="bg-sidebar">
            <CardHeader className="pb-6">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                سفارش‌های تکمیل شده
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : error ? (
                <span className="text-sm text-muted-foreground">—</span>
              ) : (
                <p className="text-xl font-bold">{formatNumber(data!.completedOrders)}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
