import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Foot } from '../../components/Foot.tsx';
import { QuietHome } from '../../components/QuietHome.tsx';
import { Waiting } from '../../components/Waiting.tsx';
import { SITE_NAME } from '../../lib/site.ts';
import type { Who } from '../../lib/who.ts';

export const dynamic = 'force-dynamic';

const title = 'AI가 조용하다던 그곳, 지금 몇 명?';
const description = 'AI가 조용하거나 여유롭다고 쓴 서울의 장소마다 지금 몇 명 있는지, 어느 시각에 그 말이 사람에 묻히는지 보여드려요.';
export const metadata: Metadata = { title, description, alternates: { canonical: '/quiet' }, openGraph: { title, description, url: '/quiet' } };

export default async function QuietPage({ searchParams }: { searchParams: Promise<{ who?: string | string[] }> }) {
  const who: Who = (await searchParams).who === 'family' ? 'family' : 'date';
  return (
    <>
      <header className="wrap mast">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <h1>AI가 조용하다던 그곳,<br />지금 몇 명?</h1>
        <nav className="tabs" aria-label="누구와 나가는지 고르기">
          <Link href="/quiet" aria-current={who === 'date' ? 'page' : undefined}>데이트</Link>
          <Link href="/quiet?who=family" aria-current={who === 'family' ? 'page' : undefined}>가족 외출</Link>
        </nav>
      </header>
      <main>
        <Suspense key={who} fallback={<Waiting />}><QuietHome who={who} /></Suspense>
        <p className="wrap"><Link className="button" href={`/${who}`}>세 곳을 덜 붐비는 순서로 가기</Link></p>
      </main>
      <Foot />
    </>
  );
}
