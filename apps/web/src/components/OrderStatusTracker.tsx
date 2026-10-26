'use client';

import React, { useEffect, useState } from 'react';
import { socket } from '@/lib/socket';
import { ORDER_STATUS_LABELS, OrderItem, OrderStatus } from '@restaurant/types';
import { useOrderStore } from '@/store/order-store';
import {
  ClipboardCheck,
  BadgeCheck,
  CookingPot,
  PackageCheck,
  CircleCheck,
  type LucideIcon,
  CircleX,
} from 'lucide-react';
import { formatNumber } from '@restaurant/ui';

const ORDER_STATUS_MESSAGES: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'سفارشت تو صف تأییده، یه نفس بگیر! ☕😴',
  [OrderStatus.CONFIRMED]: 'سفارشت تأیید شد؛ بزن بریم! 🎉🙌',
  [OrderStatus.PREPARING]: 'سرآشپز دست‌به‌کار شده... 😍',
  [OrderStatus.READY]: 'سفارشت آماده‌ست؛ بیا که سرد نشه! 🍔🔥',
  [OrderStatus.COMPLETED]: 'نوش جونت! امیدواریم لذت برده باشی 😋❤️',
  [OrderStatus.CANCELLED]: 'اوه! این سفارش لغو شده 😕💔',
};

const ORDER_STEPS: {
  status: OrderStatus;
  label: string;
  icon: LucideIcon;
}[] = [
  {
    status: OrderStatus.PENDING,
    label: ORDER_STATUS_LABELS[OrderStatus.PENDING],
    icon: ClipboardCheck,
  },
  {
    status: OrderStatus.CONFIRMED,
    label: ORDER_STATUS_LABELS[OrderStatus.CONFIRMED],
    icon: BadgeCheck,
  },
  {
    status: OrderStatus.PREPARING,
    label: ORDER_STATUS_LABELS[OrderStatus.PREPARING],
    icon: CookingPot,
  },
  {
    status: OrderStatus.READY,
    label: ORDER_STATUS_LABELS[OrderStatus.READY],
    icon: PackageCheck,
  },
  {
    status: OrderStatus.COMPLETED,
    label: ORDER_STATUS_LABELS[OrderStatus.COMPLETED],
    icon: CircleCheck,
  },
];

export interface OrderStatusUpdatedPayload {
  orderNumber: number;
  status: OrderStatus;
  orderItems: OrderItem[];
}

interface Props {
  orderNumber: number;
  initialData: OrderStatusUpdatedPayload | undefined;
}

export function OrderStatusTracker({ orderNumber, initialData }: Props) {
  const [orderData, setOrderData] = useState<OrderStatusUpdatedPayload | undefined>(initialData);
  const status: OrderStatus = orderData?.status ?? OrderStatus.PENDING;

  const currentStepIndex = ORDER_STEPS.findIndex((step) => step.status === status);

  const clearOrderNumber = useOrderStore((state) => state.clearOrderNumber);

  useEffect(() => {
    const handleStatusUpdated = (payload: OrderStatusUpdatedPayload): void => {
      setOrderData(payload);
    };

    const joinOrderRoom = () => {
      socket.emit('order.join', { orderNumber }, (response: { success: boolean }) => {
        console.log('Join room response:', response);
      });
    };

    socket.on('order.status.updated', handleStatusUpdated);
    socket.on('connect', joinOrderRoom);

    if (socket.connected) {
      joinOrderRoom();
    }

    return () => {
      socket.off('order.status.updated', handleStatusUpdated);
      socket.off('connect', joinOrderRoom);
    };
  }, [orderNumber]);

  useEffect(() => {
    if (orderData?.status !== 'COMPLETED' && orderData?.status !== 'CANCELLED') {
      return;
    }

    const timeoutId = setTimeout(() => {
      clearOrderNumber();
    }, 10_000);

    return () => clearTimeout(timeoutId);
  }, [orderData?.status, clearOrderNumber]);

  return (
    <div>
      <div className="w-fit bg-primary rounded-full px-6 py-2 mx-auto">
        <p className="font-medium text-white">{ORDER_STATUS_LABELS[status]}</p>
      </div>

      {status === OrderStatus.CANCELLED ? (
        <div className="mt-4 flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-destructive">
          <CircleX className="h-6 w-6 shrink-0" />
          <span className="font-medium">{ORDER_STATUS_LABELS[OrderStatus.CANCELLED]}</span>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-row items-center">
            {ORDER_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isReached = index <= currentStepIndex;
              const isConnectorCompleted = index < currentStepIndex;

              return (
                <React.Fragment key={step.status}>
                  <div className="relative flex shrink-0 flex-col items-center gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 sm:h-12 sm:w-12 ${
                        isReached ? 'bg-green-500 text-white' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                  </div>

                  {index < ORDER_STEPS.length - 1 && (
                    <div
                      className={`mx-1 h-1 min-w-2 flex-1 rounded-full transition-colors duration-300 sm:mx-2 ${
                        isConnectorCompleted ? 'bg-green-500' : 'bg-muted'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <p className="mt-8 text-center text-lg font-medium">{ORDER_STATUS_MESSAGES[status]}</p>

          <div className="bg-muted rounded-lg border mt-6 p-4">
            {orderData?.orderItems.map((item, index) => (
              <React.Fragment key={item.id}>
                <div className="flex flex-row items-center justify-between">
                  <p>{item.name}</p>
                  <p>{formatNumber(item.quantity)} عدد</p>
                </div>
                {index !== orderData.orderItems.length - 1 && (
                  <div className="w-full h-[1.5px] shrink-0 bg-foreground opacity-10 my-2" />
                )}
              </React.Fragment>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
