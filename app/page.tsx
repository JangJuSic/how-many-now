import Link from 'next/link';
import { Foot } from '../components/Foot.tsx';
import { PlaceRow } from '../components/PlaceRow.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { getPicks } from '../lib/genrank.ts';
import { QUESTIONS, type Pick } from '../lib/questions.ts';
import { exactMatch, type Match } from '../lib/search.ts';

export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };

const START = ['경복궁', '서울숲', 'N서울타워', '국립중앙박물관', '서울식물원'].map((n) => exactMatch(n)!);

export default async function Home() {
  const [weekend, hot] = await Promise.all([getPicks(QUESTIONS[0]), getPicks(QUESTIONS[1])]);
  const seen = new Set<string>();
  const picks = [...(weekend?.picks ?? []), ...(hot?.picks ?? [])]
    .filter((p): p is Pick & { match: Match } => !!p.match && !seen.has(p.match.place.name) && !!seen.add(p.match.place.name))
    .slice(0, 5);
  const byAi = picks.length > 0;

  return (
    <>
      <SearchBar />
      <main>
        <section className="ground">
          <div className="wrap">
            <h1>지금 가면<br />몇 명 있을까?</h1>
            <p className="lead">
              {byAi ? 'AI가 놀러 가라고 추천한 곳에 지금 있는 사람 수예요.' : '서울에서 놀 곳을 찾으면 지금 있는 사람 수를 알려드려요.'}
            </p>
            <ul className="rows">
              {(byAi ? picks.map((p) => p.match) : START).map((match) => (
                <PlaceRow key={match.place.name} match={match} />
              ))}
            </ul>
          </div>
        </section>
        <section className="wrap section">
          <h2>어떤 날이에요?</h2>
          <ul className="rows">
            {QUESTIONS.map((q) => (
              <li key={q.key}>
                <Link href={`/go/${encodeURIComponent(q.key)}`} prefetch={false}>
                  <strong>{q.title}</strong>
                  <span className="num">보기</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Foot week={weekend?.week ?? hot?.week} />
    </>
  );
}
