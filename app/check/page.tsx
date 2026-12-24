import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from '../../components/Check.tsx';
import { Tabs } from '../../components/Tabs.tsx';
import { Foot } from '../../components/Foot.tsx';
import { slugOf } from '../../lib/search.ts';
import { PLACES } from '../../lib/places.ts';
import { getMap } from '../../lib/seoul.ts';

export const dynamic = 'force-dynamic';

const title = '내가 받은 AI 답 확인하기';
const description = 'AI가 추천한 서울 장소를 붙여 넣으면, 장소마다 지금 사람이 대략 몇 명인지와 여유로운 시각을 알려드려요.';
export const metadata: Metadata = { title, description, alternates: { canonical: '/check' }, openGraph: { title, description, url: '/check' } };

export default async function CheckPage() {
  const crowds = Object.fromEntries((await getMap()).map((s) => [s.slug, s.crowd]));
  const slugs = Object.fromEntries(PLACES.filter((p) => p.fun).map((p) => [p.name, slugOf(p)]));
  return (
    <>
      <header className="wrap mast">
        <Link href="/" className="brand">지금 몇 명</Link>
        <h1>{title}</h1>
        <Tabs on="mine" />
        <p>AI에게 받은 추천을 그대로 붙여 넣으세요. 글은 이 화면 안에서만 읽고 어디에도 보내지 않아요.</p>
      </header>
      <main><Check crowds={crowds} slugs={slugs} /></main>
      <Foot />
    </>
  );
}
