import Link from 'next/link';
import { WHO, type Who } from '../lib/who.ts';

/** 누구와 나가는지, 아니면 내가 받은 답이 있는지 고른다. */
export function Tabs({ on }: { on: Who | 'mine' }) {
  return (
    <nav className="tabs" aria-label="누구와 나가는지 고르기">
      <Link href={WHO.date.path} aria-current={on === 'date' ? 'page' : undefined}>{WHO.date.tab}</Link>
      <Link href={WHO.family.path} aria-current={on === 'family' ? 'page' : undefined}>{WHO.family.tab}</Link>
      <Link href="/check" aria-current={on === 'mine' ? 'page' : undefined}>내가 받은 답</Link>
    </nav>
  );
}
