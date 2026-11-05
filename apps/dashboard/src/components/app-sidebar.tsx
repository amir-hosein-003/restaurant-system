"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  FolderOpen,
  BarChart3,
  Settings,
  LogOut,
  GalleryVerticalEnd,
  Users,
} from 'lucide-react';

import {
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { clearToken } from "@/lib/api-client";

const menuItems = [
  { href: '/', label: 'داشبورد', icon: LayoutDashboard },
  { href: '/orders', label: 'سفارش‌ها', icon: ShoppingBag },
  { href: '/tables', label: 'میزها', icon: UtensilsCrossed },
  { href: '/menu', label: 'منو', icon: UtensilsCrossed },
  { href: '/categories', label: 'دسته‌بندی‌ها', icon: FolderOpen },
  { href: '/staff', label: 'کارمندان', icon: Users },
  { href: '/analytics', label: 'تحلیل و درآمد', icon: BarChart3 },
  { href: '/settings', label: 'تنظیمات', icon: Settings },
];

const AppSidebar = ({ ...props }) => {
  const pathName = usePathname();
  const router = useRouter();

  const logout = () => {
    clearToken();
    router.push('/login');
  };

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      side="right"
      {...props}
      dir="rtl"
    >
      <SidebarHeader className="">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg">
              <Link href="/" className="flex flex-row items-center gap-2">
                <GalleryVerticalEnd className="size-4" />
                <span className="font-semibold text-lg">پنل مدیریت</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu className="mt-4 gap-2">
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton
                isActive={pathName === item.href}
                className={`h-10 ${pathName === item.href && "bg-accent"}`}
              >
                <Link href={item.href} className="flex flex-row items-center gap-2">
                  <item.icon className="size-5" />
                  <span className="text-lg">{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              onClick={logout}
              className="cursor-pointer"
            >
              <div className="text-destructive flex flex-row items-center gap-2">
                <LogOut className="size-4" />
                <span className="font-medium">خروج</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
