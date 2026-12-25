import type { Metadata } from 'next';
import { Foot } from '../../components/Foot.tsx';
import { SearchBar } from '../../components/SearchBar.tsx';
import { Seoul, SeoulWaiting } from '../../components/Seoul.tsx';
import { Soon } from '../../components/Soon.tsx';
import { getPicks } from '../../lib/genrank.ts';
import { QUESTIONS } from '../../lib/questions.ts';

export const dynamic = 'force-dynamic';
const title = '서울 지도로 보기';
const description = '서울 놀 곳 70곳에 지금 사람이 대략 몇 명 있는지 지도에서 보고, 12시간 뒤까지 시각을 바꿔 봐요.';
export const metadata: Metadata = { title, description, alternates: { canonical: '/map' }, openGraph: { title, description, url: '/map' } };

export default async function MapPage() {
  const picks = await getPicks(QUESTIONS[0]);
  return (
    <>
      <SearchBar title="서울 놀 곳, 지금 몇 명?" />
      <main>
        <Soon view={Seoul({})} fallback={<SeoulWaiting />} />
      </main>
      <Foot week={picks?.week} map />
    </>
  );
}
