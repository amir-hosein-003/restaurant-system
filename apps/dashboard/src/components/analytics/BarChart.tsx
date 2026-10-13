'use client';

import React, { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, Skeleton, formatNumber } from '@restaurant/ui';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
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

type TooltipFormatter = NonNullable<ComponentProps<typeof ChartTooltipContent>['formatter']>;

const chartData = [
  { date: '2024-04-01', desktop: 222, mobile: 150 },
  { date: '2024-04-02', desktop: 97, mobile: 180 },
  { date: '2024-04-03', desktop: 167, mobile: 120 },
  { date: '2024-04-04', desktop: 242, mobile: 260 },
  { date: '2024-04-05', desktop: 373, mobile: 290 },
  { date: '2024-04-06', desktop: 301, mobile: 340 },
  { date: '2024-04-07', desktop: 245, mobile: 180 },
  { date: '2024-04-08', desktop: 409, mobile: 320 },
  { date: '2024-04-09', desktop: 59, mobile: 110 },
  { date: '2024-04-10', desktop: 261, mobile: 190 },
  { date: '2024-04-11', desktop: 327, mobile: 350 },
  { date: '2024-04-12', desktop: 292, mobile: 210 },
  { date: '2024-04-13', desktop: 342, mobile: 380 },
  { date: '2024-04-14', desktop: 137, mobile: 220 },
  { date: '2024-04-15', desktop: 120, mobile: 170 },
  { date: '2024-04-16', desktop: 138, mobile: 190 },
  { date: '2024-04-17', desktop: 446, mobile: 360 },
  { date: '2024-04-18', desktop: 364, mobile: 410 },
  { date: '2024-04-19', desktop: 243, mobile: 180 },
  { date: '2024-04-20', desktop: 89, mobile: 150 },
  { date: '2024-04-21', desktop: 137, mobile: 200 },
  { date: '2024-04-22', desktop: 224, mobile: 170 },
  { date: '2024-04-23', desktop: 138, mobile: 230 },
  { date: '2024-04-24', desktop: 387, mobile: 290 },
  { date: '2024-04-25', desktop: 215, mobile: 250 },
  { date: '2024-04-26', desktop: 75, mobile: 130 },
  { date: '2024-04-27', desktop: 383, mobile: 420 },
  { date: '2024-04-28', desktop: 122, mobile: 180 },
  { date: '2024-04-29', desktop: 315, mobile: 240 },
  { date: '2024-04-30', desktop: 454, mobile: 380 },
];

const chartConfig = {
  views: {
    label: 'Page Views',
  },
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const items = [
  { label: 'یک ماه انتخاب کنید', value: null },
  { label: 'فروردین', value: 'فروردین' },
  { label: 'اردیبهشت', value: 'اردیبهشت' },
  { label: 'خرداد', value: 'خرداد' },
  { label: 'تیر', value: 'تیر' },
  { label: 'مرداد', value: 'مرداد' },
  { label: 'شهریور', value: 'شهریور' },
  { label: 'مهر', value: 'مهر' },
  { label: 'آبان', value: 'آبان' },
  { label: 'آذر', value: 'آذر' },
  { label: 'دی', value: 'دی' },
  { label: 'بهمن', value: 'بهمن' },
  { label: 'اسفند', value: 'اسفند' },
];

const BarChartPage = () => {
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
        <CardTitle>درآمد ماهانه</CardTitle>
        <Select items={items}>
          <SelectTrigger className="w-full max-w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="center">
            <SelectGroup>
              <SelectLabel>لیست ماه ها</SelectLabel>
              {items.map((item) => (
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
          <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full">
            <BarChart
              accessibilityLayer
              data={chartData}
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
                    nameKey="views"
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
              <Bar dataKey="desktop" fill="var(--color-desktop)" />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default BarChartPage;
