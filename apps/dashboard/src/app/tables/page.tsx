'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import Link from 'next/link';
import { authFetch } from '@/lib/api-client';
import { Badge, Button, Card, CardContent, Input, Label, Skeleton } from '@restaurant/ui';
import type { RestaurantTable } from '@restaurant/types';
import { Plus, Pencil, Trash2, QrCode, Eye } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function TablesPage() {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, control } = useForm();

  const { data: tables, isLoading, error, refetch } = useQuery({
    queryKey: ['tables'],
    queryFn: () => authFetch<RestaurantTable[]>('/tables'),
    retry: false,
  });

  const handleRetry = () => {
    refetch();
  };

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      editingId
        ? authFetch(`/tables/${editingId}`, { method: 'PATCH', body: JSON.stringify(data) })
        : authFetch('/tables', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      reset();
      setEditingId(null);
      setShowForm(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => authFetch(`/tables/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tables'] }),
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  return (
    <div>
      {/* Error Banner */}
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <div className="flex items-center justify-between">
            <span>خطا در بارگذاری میزها</span>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              تلاش مجدد
            </Button>
          </div>
        </div>
      )}

      <div className="mb-6 flex items-center justify-end">
        <Button
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
            reset();
          }}
        >
          <Plus className="h-4 w-4" /> افزودن میز
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <form
              onSubmit={handleSubmit((data) =>
                saveMutation.mutate({
                  name: data.name,
                  code: data.code,
                  isActive: data.isActive === true || data.isActive === 'true',
                  allowOrders: data.allowOrders === true || data.allowOrders === 'true',
                }),
              )}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div>
                <Label>نام میز</Label>
                <Input {...register('name')} className="mt-1" />
              </div>
              <div>
                <Label>کد عمومی</Label>
                <Input {...register('code')} className="mt-1" dir="ltr" maxLength={5} />
              </div>
              <div>
                <Label>وضعیت فعال</Label>

                <Controller
                  name="isActive"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={String(field.value ?? true) === 'true' ? 'فعال' : 'غیرفعال'}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger className="mt-1 bg-background min-h-12 w-full">
                        <SelectValue placeholder="انتخاب وضعیت" />
                      </SelectTrigger>

                      <SelectContent className={'w-full h-auto border-none p-2'}>
                        <SelectItem value="true">فعال</SelectItem>
                        <SelectItem value="false">غیرفعال</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div>
                <Label>ثبت سفارش</Label>

                <Controller
                  name="allowOrders"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={String(field.value ?? true) === 'true' ? 'مجاز' : 'غیرمجاز'}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger className="mt-1 bg-background min-h-12 w-full">
                        <SelectValue placeholder="انتخاب وضعیت" />
                      </SelectTrigger>

                      <SelectContent className={'w-full h-auto border-none p-2'}>
                        <SelectItem value="true">مجاز</SelectItem>
                        <SelectItem value="false">غیرمجاز</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="flex items-end gap-2 sm:col-span-2">
                <Button type="submit">{editingId ? 'ذخیره' : 'افزودن'}</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    reset();
                  }}
                >
                  انصراف
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40" />)
        ) : error ? (
          <div className="col-span-full rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
            خطایی در بارگذاری میزها رخ داده است
          </div>
        ) : tables?.length === 0 ? (
          <div className="col-span-full rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            هنوز میزی ایجاد نشده است.
          </div>
        ) : (
          tables?.map((table) => (
              <Card key={table.id}>
                <CardContent className="space-y-4 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-bold">{table.name || `میز ${table.code}`}</p>
                      <p className="text-sm text-muted-foreground">کد: {table.code}</p>
                    </div>
                    <Badge variant={table.status === 'OCCUPIED' ? 'secondary' : 'outline'}>
                      {table.status === 'OCCUPIED' ? 'اشغال' : 'خالی'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{table.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                    <Badge variant="outline">
                      {table.allowOrders ? 'درخواست‌پذیر' : 'غیرفعال برای سفارش'}
                    </Badge>
                  </div>

                  {table.activeOrder ? (
                    <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                      <p className="font-semibold">سفارش فعال: #{table.activeOrder.orderNumber}</p>
                      <p>وضعیت: {table.activeOrder.status}</p>
                      <p>جمع: {table.activeOrder.totalAmount}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">سفارش فعالی وجود ندارد.</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/tables/${table.id}`}>
                        <Eye className="h-4 w-4" /> جزئیات
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingId(table.id);
                        setShowForm(true);
                        setValue('name', table.name || '');
                        setValue('code', table.code);
                        setValue('isActive', table.isActive);
                        setValue('allowOrders', table.allowOrders);
                      }}
                    >
                      <Pencil className="h-4 w-4" /> ویرایش
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(table.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" /> حذف
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/tables/${table.id}/qr`}>
                        <QrCode className="h-4 w-4" /> QR
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
        )}
      </div>
    </div>
  );
}
