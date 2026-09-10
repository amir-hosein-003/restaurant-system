'use client';

import { useQuery } from '@tanstack/react-query';
import { authFetch } from '@/lib/api-client';
import { Card, CardContent, CardHeader, CardTitle, Skeleton, formatPrice, formatNumber } from '@restaurant/ui';
import type { RevenueDataPoint, TopSellingItem, PaymentMethodStats } from '@restaurant/types';
import { PAYMENT_METHOD_LABELS } from '@restaurant/types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

const COLORS = ['#c2410c', '#ea580c', '#f97316', '#fb923c'];

export default function AnalyticsPage() {
  const { data: revenue, isLoading: revenueLoading } = useQuery({
    queryKey: ['analytics-revenue'],
    queryFn: () => authFetch<RevenueDataPoint[]>('/analytics/revenue'),
  });

  const { data: topItems, isLoading: topLoading } = useQuery({
    queryKey: ['analytics-top-items'],
    queryFn: () => authFetch<TopSellingItem[]>('/analytics/top-items'),
  });

  const { data: paymentStats, isLoading: paymentLoading } = useQuery({
    queryKey: ['analytics-payment-methods'],
    queryFn: () => authFetch<PaymentMethodStats[]>('/analytics/payment-methods'),
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">تحلیل و درآمد</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>درآمد در طول زمان</CardTitle>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <Skeleton className="h-64" />
            ) : !revenue?.length ? (
              <p className="py-16 text-center text-muted-foreground">داده‌ای موجود نیست</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={revenue}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => [formatPrice(value), 'درآمد']}
                    labelFormatter={(label) => `تاریخ: ${label}`}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#c2410c" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>پرفروش‌ترین آیتم‌ها</CardTitle>
          </CardHeader>
          <CardContent>
            {topLoading ? (
              <Skeleton className="h-64" />
            ) : !topItems?.length ? (
              <p className="py-16 text-center text-muted-foreground">داده‌ای موجود نیست</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={topItems.slice(0, 8)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => [formatNumber(value), 'تعداد']} />
                  <Bar dataKey="totalQuantity" fill="#c2410c" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>توزیع روش پرداخت</CardTitle>
          </CardHeader>
          <CardContent>
            {paymentLoading ? (
              <Skeleton className="h-64" />
            ) : !paymentStats?.length ? (
              <p className="py-16 text-center text-muted-foreground">داده‌ای موجود نیست</p>
            ) : (
              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={paymentStats.map((s) => ({
                        name: PAYMENT_METHOD_LABELS[s.method],
                        value: s.revenue,
                      }))}
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {paymentStats.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatPrice(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {paymentStats.map((s) => (
                    <div key={s.method} className="text-sm">
                      <span className="font-medium">{PAYMENT_METHOD_LABELS[s.method]}:</span>{' '}
                      {formatNumber(s.count)} سفارش — {formatPrice(s.revenue)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
