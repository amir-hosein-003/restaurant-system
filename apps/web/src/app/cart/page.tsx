'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button, formatPrice, Card, CardContent } from '@restaurant/ui';
import { useCartStore } from '@/store/cart-store';
import { getImageUrl } from '@/lib/api-client';
import { useTableStore } from '@/store/table-store';

export default function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, totalItems } = useCartStore();
  const tableCode = useTableStore((s) => s.tableCode);

  const url = tableCode === null ? '/' : `/?desk=${tableCode}`;

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="mb-4 text-lg text-muted-foreground">سبد خرید شما خالی است.</p>
        <Button asChild>
          <Link href={url}>مشاهده منو</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold">سبد خرید</h1>
      <div className="space-y-4">
        {items.map(({ menuItem, quantity }) => {
          const imageUrl = getImageUrl(menuItem.image);
          return (
            <Card key={menuItem.id}>
              <CardContent className="flex gap-4 p-4">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {imageUrl ? (
                    <Image src={imageUrl} alt={menuItem.name} fill className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-2xl">🍽️</div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold">{menuItem.name}</h3>
                    <Button variant="ghost" size="icon" onClick={() => removeItem(menuItem.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  <p className="text-sm text-primary">{formatPrice(menuItem.price)}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 rounded-lg border">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => updateQuantity(menuItem.id, quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-6 text-center text-sm">{quantity}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => updateQuantity(menuItem.id, quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <span className="font-semibold">{formatPrice(menuItem.price * quantity)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 space-y-4 rounded-xl border bg-card p-6">
        <div className="flex justify-between text-lg">
          <span>جمع کل ({totalItems()} قلم)</span>
          <span className="font-bold text-primary">{formatPrice(subtotal())}</span>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" asChild>
            <Link href={url}>ادامه خرید</Link>
          </Button>
          <Button className="flex-1" asChild>
            <Link href="/checkout">تسویه حساب</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
