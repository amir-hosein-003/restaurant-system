'use client';

import { Dispatch, SetStateAction, useCallback, useEffect, useRef } from 'react';
import { formatNumber } from '@restaurant/ui';
import { useCartStore } from '@/store/cart-store';
import Link from 'next/link';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { X } from 'lucide-react';
import Image from 'next/image';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button, formatPrice, Card, CardContent } from '@restaurant/ui';
import { getImageUrl } from '@/lib/api-client';
import { useTableStore } from '@/store/table-store';

interface CartBoxProps {
  setIsOpen: Dispatch<SetStateAction<boolean>>;
}

const CartBox = ({ setIsOpen }: CartBoxProps) => {
  const orderCardRef = useRef<HTMLDivElement>(null);
  const { items, updateQuantity, removeItem, subtotal, totalItems } = useCartStore();
  const tableCode = useTableStore((s) => s.tableCode);
  const url = tableCode === null ? '/' : `/?desk=${tableCode}`;

  const { contextSafe } = useGSAP();

  const handleClick = useCallback(() => {
    const card = orderCardRef.current;

    if (!card) return;

    const animateOut = contextSafe(() => {
      gsap.to(card, {
        x: -100,
        duration: 0.6,
        opacity: 0,
        ease: 'power3.out',
        onComplete: () => setIsOpen(false),
      });
    });

    animateOut();
  }, [contextSafe, setIsOpen]);

  useEffect(() => {
    const card = orderCardRef.current;
    if (!card) return;

    const context = gsap.context(() => {
      gsap.from(card, {
        x: 100,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out',
      });
    });

    return () => context.revert();
  }, []);

  return (
    <div
      ref={orderCardRef}
      className="min-h-96 sm:max-w-md sticky bottom-24 bg-card border rounded-lg shadow-sm transition-shadow hover:shadow-md mb-4"
    >
      <div className="flex flex-row items-center justify-between border-b p-2">
        <p className="font-semibold px-4">سفارش من</p>
        <Button variant={'ghost'} size={'icon'} onClick={() => handleClick()}>
          <X size={26} />
        </Button>
      </div>

      <div className="custom-scrollbar space-y-4 min-h-96 max-h-96 overflow-y-auto p-4">
        {items.map(({ menuItem, quantity }) => {
          const imageUrl = getImageUrl(menuItem.image);
          return (
            <Card key={menuItem.id}>
              <CardContent className="p-4">
                <div className="flex gap-4 ">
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
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          removeItem(menuItem.id);
                          if (totalItems() === 0) setIsOpen(false);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <p className="text-sm text-primary">{formatPrice(menuItem.price)}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center gap-2 rounded-lg border">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        updateQuantity(menuItem.id, quantity - 1);
                        if (totalItems() === 0) setIsOpen(false);
                      }}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-6 text-center text-sm">{formatNumber(quantity)}</span>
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
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="space-y-4 border-t p-4">
        <div className="flex justify-between text-lg">
          <span>جمع کل ({formatNumber(totalItems())} قلم)</span>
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
};

export default CartBox;
