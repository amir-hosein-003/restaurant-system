import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TableStore {
  tableCode: string | null;
  setTableCode: (code: string | null) => void;
  clearTableCode: () => void;
}

export const useTableStore = create<TableStore>()(
  persist(
    (set) => ({
      tableCode: null,
      setTableCode: (code) => set({ tableCode: code }),
      clearTableCode: () => set({ tableCode: null }),
    }),
    { name: 'restaurant-table-context' },
  ),
);
