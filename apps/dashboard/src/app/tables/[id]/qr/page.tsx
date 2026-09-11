'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { authFetch } from '@/lib/api-client';
import { Button, Card, CardContent, Skeleton } from '@restaurant/ui';
import type { RestaurantTable } from '@restaurant/types';

export default function TableQrPage() {
  const { id } = useParams<{ id: string }>();
  const { data: table, isLoading } = useQuery({
    queryKey: ['table-qr', id],
    queryFn: () => authFetch<RestaurantTable>(`/tables/${id}`),
  });

  const customerUrl = useMemo(() => {
    if (!table?.code || typeof window === 'undefined') return '';
    const url = new URL('/', "http://localhost:3000");
    url.searchParams.set('desk', table.code);
    return url.toString();
  }, [table?.code]);

  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (!table) return <p>میز یافت نشد.</p>;

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-qr-card, .print-qr-card * { visibility: visible; }
          .print-qr-card {
            position: absolute;
            inset: 0;
            padding: 0;
            border: none;
            box-shadow: none;
            background: white;
          }
          .print-actions {
            display: none !important;
          }
        }
      `}</style>

      <div className="space-y-6">
        <h1 className="text-2xl font-bold">QR کد میز</h1>

        <Card className="print-qr-card">
          <CardContent className="p-8 text-center">
            <div className="mb-3 text-xl font-bold">
              {table.name || `میز ${table.code}`}
            </div>

            <div className="mx-auto mb-4 flex h-[350px] w-[350px] items-center justify-center rounded-xl border bg-white p-4 shadow-sm">
              {customerUrl ? <QRCodeSVG value={customerUrl} size={560} bgColor="#ffffff" fgColor="#111827" includeMargin /> : <Skeleton className="h-full w-full" />}
            </div>

            <p className="mb-1 text-sm text-muted-foreground">کد میز: {table.code}</p>
            <p className="mb-6 break-all text-xs text-muted-foreground">{customerUrl}</p>

            <div className="print-actions flex flex-wrap justify-center gap-2">
              <Button type="button" onClick={() => window.print()}>
                چاپ QR
              </Button>
              <Button asChild variant="outline">
                <Link href="/tables">بازگشت</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
