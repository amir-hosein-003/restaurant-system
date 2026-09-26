'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { TooltipProvider } from '@/components/ui/tooltip';
import { DirectionProvider } from '@/components/ui/direction';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30 * 1000, retry: 1 } } }),
  );

  return (
    <NuqsAdapter>
      <QueryClientProvider client={queryClient}>
        <DirectionProvider dir="rtl" direction="rtl">
          <TooltipProvider>{children}</TooltipProvider>
        </DirectionProvider>
      </QueryClientProvider>
    </NuqsAdapter>
  );
}
