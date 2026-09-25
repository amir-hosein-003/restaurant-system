'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

import { getToken } from '@/lib/api-client';
// import { DashboardLayout } from '@/components/dashboard-layout';
import DashboardLayoutV2 from '@/components/dashboard-layout-v2';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === '/login') return;
    if (!getToken()) router.replace('/login');
  }, [pathname, router]);

  if (pathname === '/login') return <>{children}</>;
  return <DashboardLayoutV2>{children}</DashboardLayoutV2>;
}
