import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MenuItem } from '@restaurant/types';

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

interface CartStore {
  items: CartItem[];
  addItem: (menuItem: MenuItem, quantity: number) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  removeItem: (menuItemId: string) => void;
  clearCart: () => void;
  totalItems: () => number;
  subtotal: () => number;
  checkoutLocked: boolean;
  setCheckoutLocked: (locked: boolean) => void;
  validateCartItems: (availableItems: MenuItem[]) => boolean;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (menuItem, quantity) => {
        set((state) => {
          const existing = state.items.find((i) => i.menuItem.id === menuItem.id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.menuItem.id === menuItem.id
                  ? { ...i, quantity: i.quantity + quantity }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { menuItem, quantity }] };
        });
      },
      updateQuantity: (menuItemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(menuItemId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.menuItem.id === menuItemId ? { ...i, quantity } : i,
          ),
        }));
      },
      removeItem: (menuItemId) => {
        set((state) => ({
          items: state.items.filter((i) => i.menuItem.id !== menuItemId),
        }));
      },
      clearCart: () => set({ items: [] }),
      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.menuItem.price * i.quantity, 0),
      checkoutLocked: false,
      setCheckoutLocked: (locked) => set({ checkoutLocked: locked }),
      validateCartItems: (availableItems) => {
        const availableMap = new Map(availableItems.map((item) => [item.id, item]));
        const allAvailable = get().items.every((cartItem) =>
          availableMap.has(cartItem.menuItem.id),
        );
        if (!allAvailable) {
          // Clean up unavailable items from cart
          set((state) => ({
            items: state.items.filter((cartItem) => availableMap.has(cartItem.menuItem.id)),
          }));
        }
        return allAvailable;
      },
    }),
    { name: 'restaurant-cart' },
  ),
);
