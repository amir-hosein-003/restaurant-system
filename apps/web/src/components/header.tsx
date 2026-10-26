'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { RestaurantSettings } from '@restaurant/types';
import { useTableStore } from '@/store/table-store';

export function Header() {
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiFetch<RestaurantSettings>('/settings'),
  });
  const tableCode = useTableStore((s) => s.tableCode);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto flex h-16 items-center px-4">
        <div className="flex flex-row items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-primary" />
          <Link
            href={tableCode ? `/?desk=${tableCode}` : '/'}
            className="text-xl font-bold text-primary"
          >
            {settings?.restaurantName || 'رستوران'}
          </Link>
        </div>
      </div>
    </header>
  );
}
