import { ORDER_STATUS_TRANSITIONS, OrderStatus } from '@restaurant/types';

describe('Order Status Transitions', () => {
  it('allows valid transitions from PENDING', () => {
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PENDING]).toContain(OrderStatus.CONFIRMED);
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PENDING]).toContain(OrderStatus.CANCELLED);
  });

  it('follows the expected lifecycle', () => {
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.CONFIRMED]).toContain(OrderStatus.PREPARING);
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PREPARING]).toContain(OrderStatus.READY);
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.READY]).toContain(OrderStatus.COMPLETED);
  });

  it('does not allow transitions from COMPLETED', () => {
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.COMPLETED]).toHaveLength(0);
  });

  it('does not allow transitions from CANCELLED', () => {
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.CANCELLED]).toHaveLength(0);
  });

  it('does not allow skipping stages', () => {
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PENDING]).not.toContain(OrderStatus.READY);
    expect(ORDER_STATUS_TRANSITIONS[OrderStatus.CONFIRMED]).not.toContain(OrderStatus.COMPLETED);
  });
});
