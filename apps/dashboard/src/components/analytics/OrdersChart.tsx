'use client';

import React, { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authFetch } from '@/lib/api-client';
import { Card, CardContent, CardHeader, CardTitle, Skeleton, formatNumber } from '@restaurant/ui';
import type { RevenueDataPoint } from '@restaurant/types';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { monthItems } from '@/lib/month-list';

type TooltipFormatter = NonNullable<ComponentProps<typeof ChartTooltipContent>['formatter']>;

const OrdersChart = () => {
  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ['analytics-revenue'],
    queryFn: () => authFetch<RevenueDataPoint[]>('/analytics/revenue'),
  });

  const formatter: TooltipFormatter = (value, name, item) => {
    if (typeof value !== 'number') {
      return null;
    }

    return (
      <div className="flex flex-row items-center gap-2">
        <div className="w-1 h-6 rounded-md" style={{ backgroundColor: item.color }} />
        <p>سفارش - {formatNumber(value)} عدد</p>
      </div>
    );
  };

  return (
    <Card className="bg-sidebar">
      <CardHeader className="flex flex-row items-center justify-between px-14">
        <CardTitle>سفارشات ماهانه</CardTitle>
        <Select items={monthItems}>
          <SelectTrigger className="w-full max-w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="center">
            <SelectGroup>
              <SelectLabel>لیست ماه ها</SelectLabel>
              {monthItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {revenueLoading ? (
          <Skeleton className="h-64" />
        ) : !revenueData?.length ? (
          <p className="py-16 text-center text-muted-foreground">داده‌ای موجود نیست</p>
        ) : (
          <ChartContainer config={{}}>
            <AreaChart
              accessibilityLayer
              data={revenueData}
              margin={{
                left: 32,
                right: 32,
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return date.toLocaleDateString('fa-IR', {
                    month: 'short',
                    day: 'numeric',
                  });
                }}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => {
                      return new Date(value).toLocaleDateString('fa-IR', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      });
                    }}
                  />
                }
                formatter={formatter}
              />
              <defs>
                <linearGradient id="fillOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00ffff" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#00ffff" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <Area
                dataKey="orders"
                type="natural"
                fill="url(#fillOrders)"
                fillOpacity={0.4}
                stroke="#00ffff"
                stackId="a"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default OrdersChart;
