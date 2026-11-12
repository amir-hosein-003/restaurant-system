'use client';

import { usePathname } from 'next/navigation';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { t } from '@/lib/dashboardPathObj';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';

import ThemeToggle from './ThemeToggle';

const DashboardHeader = () => {
  const pathname = usePathname();
  const pathArray = pathname.split('/');

  return (
    <header className="sticky top-6 flex h-12 shrink-0 items-center justify-between gap-2 rounded-lg border bg-sidebar px-4 my-6 mx-4 z-50">
      <div className="flex flex-row items-center gap-2">
        <SidebarTrigger className="cursor-pointer" />

        <BreadcrumbList className="flex-nowrap gap-1.5 whitespace-nowrap text-xs sm:gap-2 sm:text-sm">
          {pathname === '/' && (
            <BreadcrumbItem>
              <BreadcrumbLink href="/">داشبورد</BreadcrumbLink>
            </BreadcrumbItem>
          )}

          {pathname !== '/' && pathArray.length > 1 && (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">داشبورد</BreadcrumbLink>
              </BreadcrumbItem>

              <BreadcrumbSeparator className="rotate-180" />

              <BreadcrumbItem>
                <BreadcrumbPage>{t(pathArray[1])}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </div>
      <div className="flex flex-row items-center gap-4">
        <ThemeToggle />
      </div>
    </header>
  );
};

export default DashboardHeader;
