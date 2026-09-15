'use client';

import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { authFetch } from '@/lib/api-client';
import { Button, Input, Label, Textarea, Card, CardContent, Skeleton } from '@restaurant/ui';
import type { RestaurantSettings } from '@restaurant/types';

// const DAY_NAMES = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];

export default function SettingsPage() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => authFetch<RestaurantSettings>('/settings'),
  });

  const { register, handleSubmit, reset } = useForm<RestaurantSettings>();

  useEffect(() => {
    if (settings) reset(settings);
  }, [settings, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: Partial<RestaurantSettings>) =>
      authFetch('/settings', { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  if (isLoading) return <Skeleton className="h-96 w-full max-w-2xl" />;

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold">تنظیمات</h1>

      <form
        onSubmit={handleSubmit((data) => updateMutation.mutate(data))}
        className="space-y-6"
      >
        <Card>
          <CardContent className="space-y-4 p-4 pt-6">
            <h2 className="font-semibold">اطلاعات رستوران</h2>
            <div>
              <Label>نام رستوران</Label>
              <Input {...register('restaurantName')} className="mt-1" />
            </div>
            <div>
              <Label>توضیحات</Label>
              <Textarea {...register('description')} className="mt-1" />
            </div>
            <div>
              <Label>شماره تماس</Label>
              <Input {...register('phone')} className="mt-1" />
            </div>
            <div>
              <Label>آدرس</Label>
              <Textarea {...register('address')} className="mt-1" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-4 pt-6">
            <h2 className="font-semibold">سفارش‌گیری و پرداخت</h2>
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register('orderingEnabled')} className="accent-primary" />
              <span>فعال بودن سفارش‌گیری</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register('onlinePaymentEnabled')} className="accent-primary" />
              <span>پرداخت آنلاین</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register('posPaymentEnabled')} className="accent-primary" />
              <span>پرداخت با کارت‌خوان</span>
            </label>
          </CardContent>
        </Card>

        <Button type="submit" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}
        </Button>

        {updateMutation.isSuccess && (
          <p className="text-sm text-green-600">تنظیمات با موفقیت ذخیره شد.</p>
        )}
      </form>
    </div>
  );
}
