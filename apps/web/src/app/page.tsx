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
import OrderStatus from '@/components/order-status';
import { useOrderStore } from '@/store/order-store';
import { OrderStatusUpdatedPayload } from '@/components/OrderStatusTracker';

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isCartBoxOpen, setIsCartBoxOpen] = useState<boolean>(false);
  const [isOrderStatusOpen, setIsOrderStatusOpen] = useState<boolean>(false);
  const totalItems = useCartStore((s) => s.totalItems());
  const orderNumber = useOrderStore((s) => s.orderNumber);

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<Category[]>('/categories'),
  });

  const isValidOrderNumber =
    typeof orderNumber === 'number' && Number.isInteger(orderNumber) && orderNumber > 0;

  const { data: orderData } = useQuery({
    queryKey: ['order-number', orderNumber],
    queryFn: () => apiFetch<OrderStatusUpdatedPayload>(`/orders/order-number/${orderNumber}`),
    enabled: isValidOrderNumber,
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
              <Skeleton key={i} className="h-44 rounded-xl" />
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

        {isCartBoxOpen && totalItems && <CartBox setIsOpen={setIsCartBoxOpen} />}
        {isOrderStatusOpen && orderNumber && (
          <OrderStatus setIsOpen={setIsOrderStatusOpen} orderData={orderData} />
        )}

        <div className="w-full md:w-fit sticky bottom-6 right-4 overflow-hidden">
          <div className="flex flex-row items-center gap-4">
            {totalItems !== 0 && (
              <Button
                onClick={() => {
                  setIsOrderStatusOpen(false);
                  setIsCartBoxOpen(true);
                }}
                className="w-full md:w-36 bg-foreground hover:bg-foreground"
                size={'lg'}
              >
                سفارش من
                <span>({formatNumber(totalItems)})</span>
              </Button>
            )}
            {orderNumber && (
              <Button
                onClick={() => {
                  setIsCartBoxOpen(false);
                  setIsOrderStatusOpen(true);
                }}
                className="w-full md:w-36 bg-foreground hover:bg-foreground"
                size={'lg'}
              >
                وضعیت سفارش
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
