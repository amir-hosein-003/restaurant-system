"use client";

import { usePathname } from "next/navigation";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { t } from "@/lib/dashboardPathObj";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";

import ThemeToggle from "./ThemeToggle"

const DashboardHeader = () => {
  const pathname = usePathname();
  const pathArray = pathname.split("/");

  return (
    <header className="sticky top-6 flex h-12 shrink-0 items-center justify-between gap-2 rounded-lg border bg-sidebar px-4 my-6 mx-4 z-50">
      <div className="flex flex-row items-center gap-2">
        <SidebarTrigger className="cursor-pointer" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <Breadcrumb>
          <BreadcrumbList>
          {pathname === "/" && (
              <BreadcrumbItem>
                <BreadcrumbLink
                  href="/"
                  className=""
                  >
                  داشبورد
                </BreadcrumbLink>
              </BreadcrumbItem>
            )}
            {pathArray.length > 1 && pathname !== "/" && (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink
                    href="/"
                    className=""
                  >
                    داشبورد
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block rotate-180" />
                <BreadcrumbItem>
                  <BreadcrumbPage className="">
                    {t(pathArray[1])}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div className="flex flex-row items-center gap-4">
        <ThemeToggle />
        <div className="w-8 h-8 rounded-full bg-accent text-primary dark:text-primary flex items-center justify-center">
          a
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
