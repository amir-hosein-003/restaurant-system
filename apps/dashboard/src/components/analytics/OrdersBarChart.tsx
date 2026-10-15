'use client';

import React, { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, Skeleton, formatPrice } from '@restaurant/ui';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { authFetch } from '@/lib/api-client';
import { RevenueDataPoint } from '@restaurant/types';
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

const OrdersBarChartPage = () => {
  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ['analytics-revenue'],
    queryFn: () => authFetch<RevenueDataPoint[]>('/analytics/revenue'),
  });

  const formatter: TooltipFormatter = (value, name, item) => {
    if (typeof value !== 'number') {
      return null;
    }

    return (
      <div className="min-w-72 flex flex-row items-center gap-2">
        <div className="w-1 h-6 rounded-md" style={{ backgroundColor: item.color }} />
        <p>درآمد - {formatPrice(value)}</p>
      </div>
    );
  };

  return (
    <Card className="bg-sidebar">
      <CardHeader className="flex flex-row items-center justify-between px-14">
        <CardTitle>درآمد ماهانه</CardTitle>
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
          <Skeleton className="h-[300px]" />
        ) : !revenueData?.length ? (
          <p className="py-16 text-center text-muted-foreground">داده‌ای موجود نیست</p>
        ) : (
          <ChartContainer config={{}} className="aspect-auto h-[300px] w-full">
            <BarChart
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
                minTickGap={32}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return date.toLocaleDateString('fa-IR', {
                    month: 'short',
                    day: 'numeric',
                  });
                }}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    className="w-[150px]"
                    nameKey="revenue"
                    labelFormatter={(value) => {
                      return new Date(value).toLocaleDateString('fa-IR', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      });
                    }}
                    formatter={formatter}
                  />
                }
              />
              <Bar dataKey="revenue" fill="var(--chart-1)" />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default OrdersBarChartPage;
