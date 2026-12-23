import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Foot } from '../components/Foot.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { Seoul, SeoulWaiting } from '../components/Seoul.tsx';
import { getPicks } from '../lib/genrank.ts';
import { QUESTIONS } from '../lib/questions.ts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const picks = await getPicks(QUESTIONS[0]);
  return (
    <>
      <SearchBar title="지금 가면 몇 명 있을까?" />
      <main>
        <Suspense fallback={<SeoulWaiting />}><Seoul /></Suspense>
      </main>
      <Foot week={picks?.week} map />
    </>
  );
}
