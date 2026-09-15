'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTableStore } from '@/store/table-store';

export function TableCodeHandler() {
  const searchParams = useSearchParams();

  const setTableCode = useTableStore((state) => state.setTableCode);
  const clearTableCode = useTableStore((state) => state.clearTableCode);

  useEffect(() => {
    const desk = searchParams.get('desk');

    if (desk && /^\d{5}$/.test(desk)) {
      setTableCode(desk);
      return;
    }

    clearTableCode();
  }, [searchParams, setTableCode, clearTableCode]);

  return null;
}