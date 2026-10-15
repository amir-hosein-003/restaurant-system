'use client';

import React, { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { authFetch } from '@/lib/api-client';
import { Card, CardContent, CardHeader, CardTitle, Skeleton, formatNumber } from '@restaurant/ui';
import type { TopSellingItem } from '@restaurant/types';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

type TooltipFormatter = NonNullable<ComponentProps<typeof ChartTooltipContent>['formatter']>;

const TopItemsChart = () => {
  const { data: topItems, isLoading } = useQuery({
    queryKey: ['analytics-top-items'],
    queryFn: () => authFetch<TopSellingItem[]>('/analytics/top-items'),
  });

  const formatter: TooltipFormatter = (value, name, item) => {
    if (typeof value !== 'number') {
      return null;
    }

    return (
      <div className="flex flex-row items-center gap-2">
        <div className="w-1 h-6 bg-[#ffa600] rounded-md" />
        <p>
          {item?.payload?.name} - {formatNumber(value)} عدد
        </p>
      </div>
    );
  };

  return (
    <Card className="bg-sidebar">
      <CardHeader className="px-14">
        <CardTitle>پرفروش‌ترین آیتم‌ها</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-64" />
        ) : !topItems?.length ? (
          <p className="py-16 text-center text-muted-foreground">داده‌ای موجود نیست</p>
        ) : (
          <ChartContainer config={{}}>
            <BarChart
              accessibilityLayer
              data={topItems.slice(0, 8)}
              layout="vertical"
              margin={{
                right: 32,
                left: 32,
              }}
            >
              <CartesianGrid horizontal={false} />
              <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                tickFormatter={(value) => value.slice(0, 3)}
                hide
              />
              <XAxis
                dataKey="totalQuantity"
                type="number"
                tickFormatter={(value) => formatNumber(value)}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
                formatter={formatter}
              />
              <Bar dataKey="totalQuantity" fill="#ffa600" radius={6} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default TopItemsChart;
