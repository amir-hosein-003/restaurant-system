"use client";

import React from "react";

import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";

import AppSidebar from "./app-sidebar";
import DashboardHeader from "./DashboardHeader";

interface Props {
  children: React.ReactNode;
}

const DashboardLayoutV2 = ({ children }: Props) => {
  return (
    <SidebarProvider defaultOpen={true} >
      <AppSidebar />

      <SidebarInset className="min-w-0">
        <DashboardHeader />

        <main className="mx-4 mb-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default DashboardLayoutV2;
