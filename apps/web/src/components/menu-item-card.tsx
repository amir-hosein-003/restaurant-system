'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Minus, Plus } from 'lucide-react';
import { Button, formatNumber, formatPrice } from '@restaurant/ui';
import type { MenuItem } from '@restaurant/types';
import { useCartStore } from '@/store/cart-store';
import { getImageUrl as getImg } from '@/lib/api-client';

interface MenuItemCardProps {
  item: MenuItem;
}

export function MenuItemCard({ item }: MenuItemCardProps) {
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((s) => s.addItem);
  const imageUrl = getImg(item.image);

  return (
    <article className="overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md p-4">
      <div className="flex flex-row">
        <div className="w-[120px] h-[120px] relative shrink-0 overflow-hidden bg-muted rounded-lg">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={item.name}
              fill
              className="object-cover"
              // sizes="(max-width:768px) 100vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <span className="text-4xl">🍽️</span>
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          <div>
            <h3 className="text-lg font-semibold">{item.name}</h3>
            {item.ingredients && (
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{item.ingredients}</p>
            )}
          </div>
          <p className="text-lg font-bold text-primary">{formatPrice(item.price)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-lg border bg-background">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            aria-label="کاهش"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-8 text-center font-medium">{formatNumber(quantity)}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => setQuantity(quantity + 1)}
            aria-label="افزایش"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <Button
          className="flex-1"
          onClick={() => {
            addItem(item, quantity);
            setQuantity(1);
          }}
        >
          افزودن به سبد
        </Button>
      </div>
    </article>
  );
}
