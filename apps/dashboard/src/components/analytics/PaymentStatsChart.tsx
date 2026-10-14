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

import { Label, PolarRadiusAxis, RadialBar, RadialBarChart } from 'recharts';
import { ChartContainer } from '@/components/ui/chart';

const PaymentStatsChart = () => {
  const { data, isLoading: paymentLoading } = useQuery({
    queryKey: ['analytics-payment-methods'],
    queryFn: () => authFetch<PaymentMethodStats[]>('/analytics/payment-methods'),
  });

  const paymentStats = data ?? [];
  console.log(paymentStats);
  const chartData = [
    {
      name: 'payments',
      online: paymentStats.find((s) => s.method === 'ONLINE')?.count ?? 0,
      pos: paymentStats.find((s) => s.method === 'POS')?.count ?? 0,
    },
  ];

  const totalOrders = paymentStats.reduce((total, stat) => total + stat.count, 0);

  const percentageData = [
    {
      pos: totalOrders > 0 ? (chartData[0].pos / totalOrders) * 100 : 0,
      online: totalOrders > 0 ? (chartData[0].online / totalOrders) * 100 : 0,
    },
  ];

  console.log({ chartData, percentageData });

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
            <ChartContainer config={{}} className="mx-auto aspect-square w-full max-w-[250px]">
              <RadialBarChart
                data={percentageData}
                endAngle={180}
                innerRadius={80}
                outerRadius={110}
              >
                <RadialBar
                  dataKey="pos"
                  stackId="a"
                  cornerRadius={5}
                  fill="var(--chart-1)"
                  className="stroke-transparent stroke-2"
                />
                <RadialBar
                  dataKey="online"
                  fill="var(--chart-2)"
                  stackId="a"
                  cornerRadius={5}
                  className="stroke-transparent stroke-2"
                />
                <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                  <Label
                    content={({ viewBox }) => {
                      if (!viewBox || !('cx' in viewBox) || !('cy' in viewBox)) {
                        return null;
                      }

                      return (
                        <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) - 16}
                            className="fill-foreground text-2xl font-bold"
                          >
                            {formatNumber(totalOrders)}
                          </tspan>

                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) + 4}
                            className="fill-muted-foreground text-sm"
                          >
                            سفارش
                          </tspan>
                        </text>
                      );
                    }}
                  />
                </PolarRadiusAxis>
              </RadialBarChart>
            </ChartContainer>

            <div className="space-y-2">
              {paymentStats.map((s) => (
                <div key={s.method} className="flex flex-row items-center gap-2 text-sm">
                  <div
                    className="w-3 h-3 rounded-[3px]"
                    style={{
                      backgroundColor: s.method === 'ONLINE' ? 'var(--chart-1)' : 'var(--chart-2)',
                    }}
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
