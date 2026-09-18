import { OrderStatus } from '@restaurant/types';

export const ACTIVE_TABLE_ORDER_STATUSES = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PREPARING,
  OrderStatus.READY,
];

export function getTableStatusFromOrders(
  orders: Array<{ status: OrderStatus }> = [],
): 'EMPTY' | 'OCCUPIED' {
  return orders.some((order) => ACTIVE_TABLE_ORDER_STATUSES.includes(order.status))
    ? 'OCCUPIED'
    : 'EMPTY';
}

export function generateTableCode(existingCodes: string[] = []): string {
  let code: string;
  do {
    code = String(Math.floor(10000 + Math.random() * 90000));
  } while (existingCodes.includes(code));

  return code;
}
