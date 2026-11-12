import { ORDER_STATUS_TRANSITIONS, OrderStatus } from '@restaurant/types';

describe('OrdersService Basic Tests', () => {
  describe('order status transitions', () => {
    it('should validate order status transitions for PENDING', () => {
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PENDING]).toContain(OrderStatus.CONFIRMED);
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PENDING]).toContain(OrderStatus.CANCELLED);
    });

    it('should validate order status transitions for CONFIRMED', () => {
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.CONFIRMED]).toContain(OrderStatus.PREPARING);
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.CONFIRMED]).toContain(OrderStatus.CANCELLED);
    });

    it('should validate order status transitions for PREPARING', () => {
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PREPARING]).toContain(OrderStatus.READY);
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.PREPARING]).toContain(OrderStatus.CANCELLED);
    });

    it('should validate order status transitions for READY', () => {
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.READY]).toContain(OrderStatus.COMPLETED);
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.READY]).toContain(OrderStatus.CANCELLED);
    });

    it('should not allow transitions from COMPLETED', () => {
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.COMPLETED]).toHaveLength(0);
    });

    it('should not allow transitions from CANCELLED', () => {
      expect(ORDER_STATUS_TRANSITIONS[OrderStatus.CANCELLED]).toHaveLength(0);
    });
  });
});
