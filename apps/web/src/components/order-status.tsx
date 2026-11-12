'use client';

import React, { Dispatch, SetStateAction, useCallback, useEffect, useRef } from 'react';
import { useOrderStore } from '@/store/order-store';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { Button } from '@restaurant/ui';
import { X } from 'lucide-react';
import { OrderStatusTracker, OrderStatusUpdatedPayload } from './OrderStatusTracker';

interface OrderStatusProps {
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  orderData: OrderStatusUpdatedPayload | undefined;
}

const OrderStatus = ({ setIsOpen, orderData }: OrderStatusProps) => {
  const orderStatusRef = useRef<HTMLDivElement>(null);
  const orderNumber = useOrderStore((s) => s.orderNumber);

  const { contextSafe } = useGSAP();

  const handleClick = useCallback(() => {
    const box = orderStatusRef.current;

    if (!box) return;

    const animateOut = contextSafe(() => {
      gsap.to(box, {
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
    const box = orderStatusRef.current;
    if (!box) return;

    const context = gsap.context(() => {
      gsap.from(box, {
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
      ref={orderStatusRef}
      className="min-h-96 sm:max-w-md sticky bottom-24 bg-card border rounded-lg shadow-sm transition-shadow hover:shadow-md mb-4"
    >
      <div className="flex flex-row items-center justify-between border-b p-2">
        <span className="flex flex-row items-center gap-2 font-semibold px-4">
          <p>سفارش</p>
          <p>#{orderNumber}</p>
        </span>
        <Button variant={'ghost'} size={'icon'} onClick={() => handleClick()}>
          <X size={26} />
        </Button>
      </div>

      <div className="p-4">
        <OrderStatusTracker initialData={orderData} orderNumber={Number(orderNumber)} />
      </div>
    </div>
  );
};

export default OrderStatus;
