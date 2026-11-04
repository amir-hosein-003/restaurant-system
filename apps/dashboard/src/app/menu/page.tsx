'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authFetch } from '@/lib/api-client';
import { Button, Badge, Skeleton, formatPrice } from '@restaurant/ui';
import type { Category, MenuItem, PaginatedResponse } from '@restaurant/types';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import MenuItemForm from '@/components/menu/MenuItemForm';

export default function MenuManagementPage() {
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const { data: menu, isLoading } = useQuery({
    queryKey: ['menu-admin'],
    queryFn: () => authFetch<PaginatedResponse<MenuItem>>('/menu/admin?limit=100'),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories-all'],
    queryFn: () => authFetch<Category[]>('/categories?all=true'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      authFetch(`/menu/${id}`, {
        method: 'DELETE',
      }),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['menu-admin'],
      });
    },
  });

  const openCreateForm = () => {
    setEditingItem(null);
    setShowForm(true);
  };

  const openEditForm = (item: MenuItem) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingItem(null);
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-end">
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          افزودن آیتم
        </Button>
      </div>

      {showForm && (
        <MenuItemForm
          key={editingItem?.id ?? 'create'}
          item={editingItem}
          categories={categories}
          onCancel={closeForm}
          onSuccess={closeForm}
        />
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
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={5} className="p-3">
                      <Skeleton className="h-6" />
                    </td>
                  </tr>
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
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditForm(item)}
                          aria-label="ویرایش آیتم"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(item.id)}
                          disabled={deleteMutation.isPending}
                          aria-label="حذف آیتم"
                        >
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
