'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import { MenuItemCard } from '@/components/menu-item-card';
import { Button, formatNumber, Skeleton } from '@restaurant/ui';
import type { Category, MenuItem, PaginatedResponse } from '@restaurant/types';
import { cn } from '@restaurant/ui';
import { TableCodeHandler } from '@/components/table-code-handler';
import { useCartStore } from '@/store/cart-store';
import CartBox from '@/components/CartBox';
import { SocketConnection } from '@/components/socket-connection';

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const totalItems = useCartStore((s) => s.totalItems());

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<Category[]>('/categories'),
  });

  const {
    data: menu,
    isLoading: menuLoading,
    error,
  } = useQuery({
    queryKey: ['menu', selectedCategory],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedCategory) params.set('categoryId', selectedCategory);
      return apiFetch<PaginatedResponse<MenuItem>>(`/menu?${params}`);
    },
  });

  return (
    <>
      <SocketConnection />
      <Suspense fallback={null}>
        <TableCodeHandler />
      </Suspense>
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors',
              !selectedCategory
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground hover:bg-accent',
            )}
          >
            همه
          </button>
          {categoriesLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-20 shrink-0 rounded-full" />
              ))
            : categories?.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                    selectedCategory === cat.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground hover:bg-accent',
                  )}
                >
                  {cat.name}
                </button>
              ))}
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-center text-destructive">
            خطا در بارگذاری منو. لطفاً دوباره تلاش کنید.
          </div>
        )}

        {menuLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-80 rounded-xl" />
            ))}
          </div>
        ) : menu?.data.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            آیتمی در این دسته‌بندی یافت نشد.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-4">
            {menu?.data.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {totalItems !== 0 && (
          <div className="w-full sticky bottom-6 right-4 overflow-hidden">
            {isOpen && <CartBox setIsOpen={setIsOpen} />}
            <Button
              onClick={() => setIsOpen(true)}
              className="w-full md:w-36 bg-foreground"
              size={'lg'}
            >
              سفارش من
              <span>({formatNumber(totalItems)})</span>
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
