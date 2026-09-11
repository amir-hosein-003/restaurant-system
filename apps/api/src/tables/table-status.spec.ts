import { OrderStatus } from '@restaurant/types';
import { getTableStatusFromOrders, generateTableCode } from './table.utils';

describe('table utilities', () => {
  it('generates a 5-digit unique code', () => {
    const code = generateTableCode();

    expect(code).toMatch(/^\d{5}$/);
    expect(Number(code)).toBeGreaterThanOrEqual(10000);
    expect(Number(code)).toBeLessThanOrEqual(99999);
  });

  it('marks table as occupied when there is an active order', () => {
    const status = getTableStatusFromOrders([
      { status: OrderStatus.PENDING },
      { status: OrderStatus.COMPLETED },
    ] as any);

    expect(status).toBe('OCCUPIED');
  });

  it('marks table as empty when only historical orders exist', () => {
    const status = getTableStatusFromOrders([
      { status: OrderStatus.COMPLETED },
      { status: OrderStatus.CANCELLED },
    ] as any);

    expect(status).toBe('EMPTY');
  });
});
