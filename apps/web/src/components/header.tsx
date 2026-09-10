'use client';

import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { RestaurantSettings } from '@restaurant/types';

export function Header() {
  const totalItems = useCartStore((s) => s.totalItems());
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiFetch<RestaurantSettings>('/settings'),
  });

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="text-xl font-bold text-primary">
          {settings?.restaurantName || 'رستوران'}
        </Link>
        <Link
          href="/cart"
          className="relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent"
        >
          <ShoppingCart className="h-5 w-5" />
          <span>سبد خرید</span>
          {totalItems > 0 && (
            <span className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
              {totalItems}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
