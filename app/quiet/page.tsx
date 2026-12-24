import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Foot } from '../../components/Foot.tsx';
import { QuietHome } from '../../components/QuietHome.tsx';
import { Waiting } from '../../components/Waiting.tsx';
import { SITE_NAME } from '../../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = 'AI가 조용하다던 그곳, 지금 몇 명?';
const description = 'AI가 조용하거나 여유롭다고 쓴 서울의 장소마다 지금 몇 명 있는지, 어느 시각에 그 말이 사람에 묻히는지 보여드려요.';
export const metadata: Metadata = { title, description, alternates: { canonical: '/quiet' }, openGraph: { title, description, url: '/quiet' } };

export default function QuietPage() {
  return (
    <>
      <header className="wrap mast">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <h1>AI가 조용하다던 그곳,<br />지금 몇 명?</h1>
        <p>데이트나 가족 외출 장소가 정말 조용한지 확인하세요.</p>
      </header>
      <main>
        <Suspense fallback={<Waiting />}><QuietHome /></Suspense>
        <p className="wrap"><Link className="button" href="/">세 곳을 덜 붐비는 순서로 가기</Link></p>
      </main>
      <Foot />
    </>
  );
}
