import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Foot } from '../../../components/Foot.tsx';
import { calmHours } from '../../../lib/calm.ts';
import { Said } from '../../../components/Said.tsx';
import { ASKED, questionUrl, weekName } from '../../../lib/answers.ts';
import { about, clock } from '../../../lib/crowd.ts';
import { PLACES } from '../../../lib/places.ts';
import { getSaid } from '../../../lib/said.ts';
import { hrefOf, shortName, slugOf } from '../../../lib/search.ts';
import { getMap } from '../../../lib/seoul.ts';
import { SITE_NAME } from '../../../lib/site.ts';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props['params']) => {
  const { slug } = await params;
  return ASKED.find((q) => q.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await find(params);
  if (!q) return {};
  const title = `“${q.text}” AI가 조용하다던 곳`;
  const description = `“${q.text}”라는 질문에 AI가 조용하거나 여유롭다고 답한 서울 장소마다 지금 몇 명 있는지, 언제 여유로운지 알려드려요.`;
  const url = `/ask/${q.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function AskPage({ params }: Props) {
  const q = await find(params);
  if (!q) notFound();
  const [found, spots] = await Promise.all([getSaid(), getMap()]);
  const said = found?.said.filter((s) => s.asked === q.slug) ?? [];
  const crowds = new Map(spots.map((s) => [s.slug, s.crowd]));
  return (
    <>
      <header className="wrap mast">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <h1>“{q.text}”</h1>
        <p>이 질문에 AI가 조용하거나 여유롭다고 쓴 서울의 장소와, 지금 그곳의 사람 수예요. <a href={questionUrl(q.slug)}>GenRank.com에서 이 질문 보기</a></p>
      </header>
      <main className="wrap list">
        {!said.length && (
          <p className="fact">{found ? '이 질문의 답에서는 서울의 놀 곳이 조용하다고 쓴 문장을 찾지 못했어요.' : 'AI 답을 지금 못 불러왔어요. 조금 뒤에 다시 열어 주세요.'}</p>
        )}
        <ul className="rows said">
          {said.map((s) => {
            const place = PLACES.find((p) => p.name === s.place)!;
            const crowd = crowds.get(slugOf(place));
            return (
              <li key={s.ai + s.week + s.text}>
                <Link href={hrefOf(place)} prefetch={false}>
                  <span>
                    <span className="first"><strong>{s.spot ?? shortName(place)}</strong><b>{crowd ? about(crowd) : '지금은 몰라요'}</b></span>
                    <q><Said scene={s} /></q>
                    {crowd && <small>{clock(crowd.at)}에 잰 값. {calmHours(crowd, s.spot ?? shortName(place))}</small>}
                  </span>
                </Link>
                <p className="why"><a href={questionUrl(s.asked)}>GenRank.com, {s.ai}의 답 <span className="wk">({weekName(s.week)})</span></a></p>
              </li>
            );
          })}
        </ul>
        <Link className="button" href="/">데이트나 가족 외출로 골라 보기</Link>
      </main>
      <Foot week={found?.weeks[0]} />
    </>
  );
}
