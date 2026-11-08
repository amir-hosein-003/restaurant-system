'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authFetch } from '@/lib/api-client';
import { Button, Badge, Skeleton, Card, CardContent } from '@restaurant/ui';
import type { PaginatedResponse, StaffUser } from '@restaurant/types';
import { Plus, Pencil, Trash2, Search, Filter } from 'lucide-react';
import StaffForm from '@/components/staff/StaffForm';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function StaffManagementPage() {
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<StaffUser | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'ADMIN' | 'STAFF'>('all');

  const {
    data: staff,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['staff-admin', searchTerm, roleFilter],
    queryFn: () => {
      const params = new URLSearchParams({
        limit: '100',
        ...(searchTerm && { search: searchTerm }),
        ...(roleFilter !== 'all' && { role: roleFilter }),
      });
      return authFetch<PaginatedResponse<StaffUser>>(`/users/staff?${params}`);
    },
    retry: false,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      authFetch(`/users/staff/${id}`, {
        method: 'DELETE',
      }),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['staff-admin'],
      });
    },
  });

  const handleRetry = () => {
    refetch();
  };

  const openCreateForm = () => {
    setEditingItem(null);
    setShowForm(true);
  };

  const openEditForm = (item: StaffUser) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingItem(null);
  };

  const filteredStaff = staff?.data.filter((item) => {
    const matchesSearch = item.name.includes(searchTerm) || item.email.includes(searchTerm);
    const matchesRole = roleFilter === 'all' || item.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      {/* Error Banner */}
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <div className="flex items-center justify-between">
            <span>خطا در بارگذاری لیست کارمندان</span>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              تلاش مجدد
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          افزودن کارمند
        </Button>
      </div>

      {showForm && (
        <StaffForm
          key={editingItem?.id ?? 'create'}
          staff={editingItem}
          onCancel={closeForm}
          onSuccess={() => {
            closeForm();
            queryClient.invalidateQueries({ queryKey: ['staff-admin'] });
          }}
        />
      )}

      <Card>
        <CardContent className="p-4 pt-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="جستجو بر اساس نام یا ایمیل..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <Select
                value={roleFilter}
                onValueChange={(value) => setRoleFilter(value as 'all' | 'ADMIN' | 'STAFF')}
              >
                <SelectTrigger className="min-h-10 w-64 bg-background">
                  <SelectValue placeholder="انتخاب دسته‌بندی">
                    {roleFilter === 'all'
                      ? 'همه نقش‌ها'
                      : roleFilter === 'ADMIN'
                        ? 'مدیر'
                        : 'کارمند'}
                  </SelectValue>
                </SelectTrigger>

                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={'all'}>همه نقش‌ها</SelectItem>
                    <SelectItem value={'ADMIN'}>مدیر</SelectItem>
                    <SelectItem value={'STAFF'}>کارمند</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted">
                <tr>
                  <th className="p-3 text-right">نام</th>
                  <th className="p-3 text-right">ایمیل</th>
                  <th className="p-3 text-right">تلفن</th>
                  <th className="p-3 text-right">نقش</th>
                  <th className="p-3 text-right">وضعیت</th>
                  <th className="p-3 text-right">عملیات</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr key={index}>
                      <td colSpan={6} className="p-3">
                        <Skeleton className="h-6" />
                      </td>
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      خطایی در بارگذاری کارمندان رخ داده است
                    </td>
                  </tr>
                ) : filteredStaff?.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      کارمندی یافت نشد
                    </td>
                  </tr>
                ) : (
                  filteredStaff?.map((item) => (
                    <tr key={item.id} className="border-t even:bg-muted hover:bg-muted">
                      <td className="p-3 font-medium">{item.name}</td>
                      <td className="p-3">{item.email}</td>
                      <td className="p-3">{item.phone || '—'}</td>
                      <td className="p-3">
                        <Badge variant={item.role === 'ADMIN' ? 'default' : 'secondary'}>
                          {item.role === 'ADMIN' ? 'مدیر' : 'کارمند'}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge variant={item.isActive ? 'default' : 'secondary'}>
                          {item.isActive ? 'فعال' : 'غیرفعال'}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditForm(item)}
                            aria-label="ویرایش کارمند"
                            disabled={item.role !== 'STAFF'}
                            title={item.role === 'ADMIN' ? 'نمی‌توان مدیر را ویرایش کرد' : ''}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteMutation.mutate(item.id)}
                            disabled={deleteMutation.isPending || item.role === 'ADMIN'}
                            aria-label="حذف کارمند"
                            title={item.role === 'ADMIN' ? 'نمی‌توان مدیر را حذف کرد' : ''}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
