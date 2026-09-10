'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { authFetch } from '@/lib/api-client';
import {
  Button,
  Input,
  Label,
  Textarea,
  Card,
  CardContent,
  Badge,
  Skeleton,
  formatPrice,
} from '@restaurant/ui';
import type { Category, MenuItem, PaginatedResponse } from '@restaurant/types';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export default function MenuManagementPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const { data: menu, isLoading } = useQuery({
    queryKey: ['menu-admin'],
    queryFn: () => authFetch<PaginatedResponse<MenuItem>>('/menu/admin?limit=100'),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories-all'],
    queryFn: () => authFetch<Category[]>('/categories?all=true'),
  });

  const { register, handleSubmit, reset, setValue } = useForm();

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      editing
        ? authFetch(`/menu/${editing.id}`, { method: 'PATCH', body: JSON.stringify(data) })
        : authFetch('/menu', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-admin'] });
      setShowForm(false);
      setEditing(null);
      reset();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => authFetch(`/menu/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['menu-admin'] }),
  });

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setShowForm(true);
    setValue('name', item.name);
    setValue('ingredients', item.ingredients);
    setValue('price', item.price);
    setValue('categoryId', item.categoryId);
    setValue('description', item.description);
    setValue('isAvailable', item.isAvailable);
  };

  const openCreate = () => {
    setEditing(null);
    setShowForm(true);
    reset({ isAvailable: true, price: 0 });
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">مدیریت منو</h1>
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> افزودن آیتم</Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <form
              onSubmit={handleSubmit((data) =>
                saveMutation.mutate({
                  ...data,
                  price: Number(data.price),
                  isAvailable: data.isAvailable === true || data.isAvailable === 'true',
                }),
              )}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div>
                <Label>نام</Label>
                <Input {...register('name', { required: true })} className="mt-1" />
              </div>
              <div>
                <Label>قیمت (تومان)</Label>
                <Input type="number" {...register('price', { required: true })} className="mt-1" dir="ltr" />
              </div>
              <div>
                <Label>دسته‌بندی</Label>
                <select {...register('categoryId', { required: true })} className="mt-1 w-full rounded-lg border px-3 py-2">
                  <option value="">انتخاب...</option>
                  {categories?.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>موجود</Label>
                <select {...register('isAvailable')} className="mt-1 w-full rounded-lg border px-3 py-2">
                  <option value="true">بله</option>
                  <option value="false">خیر</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <Label>مواد تشکیل‌دهنده</Label>
                <Input {...register('ingredients')} className="mt-1" />
              </div>
              <div className="sm:col-span-2">
                <Label>توضیحات</Label>
                <Textarea {...register('description')} className="mt-1" />
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  {editing ? 'ذخیره تغییرات' : 'افزودن'}
                </Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null); }}>
                  انصراف
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="p-3 text-right">نام</th>
              <th className="p-3 text-right">دسته</th>
              <th className="p-3 text-right">قیمت</th>
              <th className="p-3 text-right">وضعیت</th>
              <th className="p-3 text-right">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-3"><Skeleton className="h-6" /></td></tr>
                ))
              : menu?.data.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3 font-medium">{item.name}</td>
                    <td className="p-3">{item.category?.name || '—'}</td>
                    <td className="p-3">{formatPrice(item.price)}</td>
                    <td className="p-3">
                      <Badge variant={item.isAvailable ? 'default' : 'secondary'}>
                        {item.isAvailable ? 'موجود' : 'ناموجود'}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
