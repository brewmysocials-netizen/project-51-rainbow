'use client';

import { useCallback, useEffect, useState } from 'react';
import { merchandiseItems } from '@/app/content/merchandise-data';

const KEY = '51r-merch-likes';
const KNOWN = new Set(merchandiseItems.map((item) => item.id));

function read(raw: string | null): number[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    return [...new Set(list.filter((id): id is number => typeof id === 'number' && KNOWN.has(id)))];
  } catch {
    return [];
  }
}

function load(): number[] {
  try {
    return read(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function useMerchLikes() {
  const [likes, setLikes] = useState<number[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLikes(load());
    try {
      localStorage.removeItem('51r-cart-v1'); // old cart, not used any more
    } catch {}

    const sync = (event: StorageEvent) => {
      if (event.key === KEY || event.key === null) setLikes(load());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const toggle = useCallback((id: number) => {
    setLikes((now) => {
      const next = now.includes(id) ? now.filter((x) => x !== id) : [id, ...now];
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {} // private mode: likes work until the page is closed
      return next;
    });
  }, []);

  return { likes, toggle };
}
