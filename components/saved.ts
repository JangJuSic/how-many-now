'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

const KEY = 'saved-places';
const listeners = new Set<() => void>();

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? '[]';
  } catch {
    return '[]';
  }
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  window.addEventListener('storage', f);
  return () => {
    listeners.delete(f);
    window.removeEventListener('storage', f);
  };
};
const parse = (text: string): string[] => {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) ? list.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
};

/** 저장한 곳. 이 기기의 브라우저에만 남고 서버로 보내지 않는다. */
export function useSaved() {
  const text = useSyncExternalStore(subscribe, read, () => '[]');
  const set = useMemo(() => new Set(parse(text)), [text]);
  const toggle = useCallback((slug: string) => {
    const next = new Set(parse(read()));
    if (!next.delete(slug)) next.add(slug);
    try {
      localStorage.setItem(KEY, JSON.stringify([...next]));
    } catch {
      // 저장을 막아 둔 브라우저에서는 아무 일도 하지 않는다.
    }
    listeners.forEach((f) => f());
  }, []);
  return { has: (slug: string) => set.has(slug), toggle };
}
