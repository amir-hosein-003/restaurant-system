'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { authFetch } from '@/lib/api-client';
import { Button, Input, Label, Card, CardContent, Badge, Skeleton } from '@restaurant/ui';
import type { Category } from '@restaurant/types';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const { register, handleSubmit, reset, setValue } = useForm();

  const {
    data: categories,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['categories-all'],
    queryFn: () => authFetch<Category[]>('/categories?all=true'),
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      editing
        ? authFetch(`/categories/${editing.id}`, { method: 'PATCH', body: JSON.stringify(data) })
        : authFetch('/categories', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories-all'] });
      setShowForm(false);
      setEditing(null);
      reset();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => authFetch(`/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories-all'] }),
  });

  const handleRetry = () => {
    refetch();
  };

  return (
    <div>
      {/* Error Banner */}
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <div className="flex items-center justify-between">
            <span>خطا در بارگذاری دسته‌بندی‌ها</span>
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
            setEditing(null);
            reset();
          }}
        >
          <Plus className="h-4 w-4" /> افزودن
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardContent className="bg-sidebar p-4">
            <form
              onSubmit={handleSubmit((data) =>
                saveMutation.mutate({
                  ...data,
                  sortOrder: Number(data.sortOrder || 0),
                  isActive: data.isActive === true || data.isActive === 'true',
                }),
              )}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div>
                <Label>نام</Label>
                <Input {...register('name', { required: true })} className="mt-1" />
              </div>
              <div>
                <Label>شناسه (slug)</Label>
                <Input {...register('slug', { required: true })} className="mt-1" dir="ltr" />
              </div>
              <div>
                <Label>ترتیب</Label>
                <Input type="number" {...register('sortOrder')} className="mt-1" dir="ltr" />
              </div>
              <div>
                <Label>فعال</Label>
                <select
                  {...register('isActive')}
                  className="mt-1 w-full rounded-lg border px-3 py-2"
                >
                  <option value="true">بله</option>
                  <option value="false">خیر</option>
                </select>
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit">{editing ? 'ذخیره' : 'افزودن'}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  انصراف
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)
        ) : error ? (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
            خطایی در بارگذاری دسته‌بندی‌ها رخ داده است
          </div>
        ) : categories?.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            هنوز دسته‌بندی‌ای ایجاد نشده است.
          </div>
        ) : (
          categories?.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between rounded-lg border bg-sidebar hover:bg-muted p-4"
            >
              <div>
                <span className="font-medium">{cat.name}</span>
                <Badge variant="outline" className="mr-2">
                  {cat.slug}
                </Badge>
                {!cat.isActive && <Badge variant="secondary">غیرفعال</Badge>}
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setEditing(cat);
                    setShowForm(true);
                    setValue('name', cat.name);
                    setValue('slug', cat.slug);
                    setValue('sortOrder', cat.sortOrder);
                    setValue('isActive', cat.isActive);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(cat.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
