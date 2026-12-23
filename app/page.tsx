import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Foot } from '../components/Foot.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { Seoul, SeoulWaiting } from '../components/Seoul.tsx';
import { getPicks } from '../lib/genrank.ts';
import { QUESTIONS } from '../lib/questions.ts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { absolute: '지금 가면 몇 명 있을까? 서울 놀 곳 사람 수' },
  description: '약속 장소를 정하고 집을 나서기 전에, AI가 추천한 서울 놀 곳에 지금 사람이 대략 몇 명 있는지 보세요. 몇 시에 붐빌지도 알려드려요.',
  alternates: { canonical: '/' },
};

export default async function Home() {
  const picks = await getPicks(QUESTIONS[0]);
  return (
    <>
      <SearchBar title="지금 가면 몇 명 있을까?" lead="친구나 연인과 만날 곳을 정할 때, 집을 나서기 전에 보세요." />
      <main>
        <Suspense fallback={<SeoulWaiting />}><Seoul /></Suspense>
      </main>
      <Foot week={picks?.week} map />
    </>
  );
}
