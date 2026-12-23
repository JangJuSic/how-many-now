'use client';

import { useSaved } from './saved.ts';

export function SaveButton({ slug }: { slug: string }) {
  const saved = useSaved();
  const on = saved.has(slug);
  return (
    <button type="button" className="save" aria-pressed={on} onClick={() => saved.toggle(slug)}>
      {on ? '저장됨' : '저장'}
    </button>
  );
}
