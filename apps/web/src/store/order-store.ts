import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface OrderStore {
  orderNumber: number | null;
  setOrderNumber: (code: string | number | null) => void;
  clearOrderNumber: () => void;
}

export const useOrderStore = create<OrderStore>()(
  persist(
    (set) => ({
      orderNumber: null,
      setOrderNumber: (code) => set({ orderNumber: Number(code) }),
      clearOrderNumber: () => set({ orderNumber: null }),
    }),
    { name: 'restaurant-Order-context' },
  ),
);
