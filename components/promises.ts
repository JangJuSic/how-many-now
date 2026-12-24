'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

/** 담아 둔 약속. 이 기기의 브라우저에만 남는다. */
export type Meeting = { slug: string; name: string; at: number; /** 담을 때 본 예측 */ seen: number; /** 담을 때의 단계 */ level?: string };

const KEY = 'meetings';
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
const parse = (text: string): Meeting[] => {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) ? list.filter((m) => m && typeof m.slug === 'string' && typeof m.name === 'string' && typeof m.at === 'number' && typeof m.seen === 'number') : [];
  } catch {
    return [];
  }
};

export function useMeetings() {
  const text = useSyncExternalStore(subscribe, read, () => '[]');
  const list = useMemo(() => parse(text).sort((a, b) => a.at - b.at), [text]);
  const save = useCallback((next: Meeting[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // 저장을 막아 둔 브라우저에서는 아무 일도 하지 않는다.
    }
    listeners.forEach((f) => f());
  }, []);
  const same = (a: Meeting, slug: string, at: number) => a.slug === slug && a.at === at;
  return {
    list,
    has: (slug: string, at: number) => list.some((m) => same(m, slug, at)),
    toggle: (m: Meeting) => {
      const now = parse(read());
      save(now.some((x) => same(x, m.slug, m.at)) ? now.filter((x) => !same(x, m.slug, m.at)) : [...now, m]);
    },
  };
}
