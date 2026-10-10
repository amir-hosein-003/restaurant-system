'use client';

import React from 'react';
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
} from '@restaurant/ui';
import type { PaymentMethodStats } from '@restaurant/types';
import { PAYMENT_METHOD_LABELS } from '@restaurant/types';
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// const COLORS = ['#FFD100', '#007BFF'];
const COLORS = ['#bc4c96', '#ffa600'];

const PaymentStatsChart = () => {
  const { data: paymentStats, isLoading: paymentLoading } = useQuery({
    queryKey: ['analytics-payment-methods'],
    queryFn: () => authFetch<PaymentMethodStats[]>('/analytics/payment-methods'),
  });

  return (
    <Card className="bg-sidebar">
      <CardHeader>
        <CardTitle>توزیع روش پرداخت</CardTitle>
      </CardHeader>
      <CardContent>
        {paymentLoading ? (
          <Skeleton className="h-64" />
        ) : !paymentStats?.length ? (
          <p className="py-16 text-center text-muted-foreground">داده‌ای موجود نیست</p>
        ) : (
          <div className="flex flex-col items-center gap-6">
            <ResponsiveContainer className="mx-auto aspect-square max-h-[250px] px-0">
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
                  label={({ name, percent }) => {
                    const percentage = Math.round((percent ?? 0) * 100);

                    return `${name} ${formatNumber(percentage)}%`;
                  }}
                >
                  {paymentStats.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {paymentStats.map((s, index) => (
                <div key={s.method} className="flex flex-row items-center gap-2 text-sm">
                  <div
                    className="w-3 h-3 rounded-[3px]"
                    style={{ backgroundColor: COLORS[index] }}
                  />
                  <span className="font-medium">{PAYMENT_METHOD_LABELS[s.method]}:</span>{' '}
                  {formatNumber(s.count)} سفارش — {formatPrice(s.revenue)}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PaymentStatsChart;
