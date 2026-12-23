import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { QuietHome } from '../components/QuietHome.tsx';
import { SITE_NAME } from '../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = 'AI가 조용하다던 그곳, 지금 몇 명?';
const description = 'AI가 추천한 서울 데이트 장소, 정말 조용할까요? AI가 쓴 문장 위로 지금 그곳의 사람 수를 보여드리고, 여유로운 시각을 찾아 약속으로 보내드려요.';
export const metadata: Metadata = {
  title: { absolute: `${title} | ${SITE_NAME}` },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/' },
};

export default function Home() {
  return (
    <>
      <header className="wrap mast">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <h1>AI가 조용하다던 그곳,<br />지금 몇 명?</h1>
        <p>AI가 골라 준 데이트 장소를 보내기 전에 확인하세요.</p>
      </header>
      <main>
        <Suspense fallback={<div className="wrap waiting"><p>AI 문장과 지금 사람 수를 불러오고 있어요</p><p className="late">평소보다 오래 걸리고 있어요. 서울시 자료가 늦게 오는 것 같아요.</p></div>}>
          <QuietHome />
        </Suspense>
      </main>
    </>
  );
}
