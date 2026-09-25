import type { Metadata } from 'next';
import { Vazirmatn, Geist } from 'next/font/google';
import { Providers } from '@/components/providers';
import { AuthGuard } from '@/components/auth-guard';
import { cn } from "@/lib/utils";

import './globals.css';

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const vazirmatn = Vazirmatn({
  subsets: ['arabic'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'پنل مدیریت رستوران',
  description: 'مدیریت سفارش‌ها، منو و تحلیل‌ها',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={cn("font-sans", geist.variable)}>
      <body className={`${vazirmatn.variable} font-sans antialiased`}>
        <Providers>
          <AuthGuard>{children}</AuthGuard>
        </Providers>
      </body>
    </html>
  );
}
