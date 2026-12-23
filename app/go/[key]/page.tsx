import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Foot } from '../../../components/Foot.tsx';
import { PlaceRow } from '../../../components/PlaceRow.tsx';
import { SearchBar } from '../../../components/SearchBar.tsx';
import { levelRank, type LiveResult } from '../../../lib/crowd.ts';
import { genrankUrl, getPicks } from '../../../lib/genrank.ts';
import { QUESTIONS, weekLabel, type Pick } from '../../../lib/questions.ts';
import type { Match } from '../../../lib/search.ts';
import { getLive } from '../../../lib/seoul.ts';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ key: string }> };
type Known = Pick & { match: Match };

const find = async (params: Props['params']) => {
  try {
    const key = decodeURIComponent((await params).key);
    return QUESTIONS.find((q) => q.key === key);
  } catch {
    return undefined;
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await find(params);
  if (!q) return {};
  const title = `${q.title}, 지금 덜 붐비는 순서`;
  const description = `AI가 추천한 ${q.title} 중에서 지금 덜 붐비는 곳부터 보여드려요. 사람 수는 서울시 실시간 자료예요.`;
  const url = `/go/${encodeURIComponent(q.key)}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

// 단계가 같으면 사람 수가 적은 곳부터. 값을 못 받은 곳은 맨 뒤.
const order = (r: LiveResult) => (r.ok ? levelRank(r.live.level) * 1e7 + r.live.max : 1e9);

export default async function GoPage({ params }: Props) {
  const q = await find(params);
  if (!q) notFound();
  const data = await getPicks(q);
  const known = (data?.picks ?? []).filter((p): p is Known => !!p.match);
  const places = [...new Map(known.map((p) => [p.match.place.name, p] as const).reverse()).values()].reverse().slice(0, 8);
  const rows = (await Promise.all(places.map(async (p) => ({ ...p, result: await getLive(p.match.place) })))).sort(
    (a, b) => order(a.result) - order(b.result),
  );
  const unknown = (data?.picks ?? []).filter((p) => !p.match).slice(0, 8);

  return (
    <>
      <SearchBar />
      <main>
        <section className={rows.length ? 'ground' : 'ground quiet'}>
          <div className="wrap">
            <h1>{q.title}</h1>
            {rows.length > 0 && <p className="lead">AI가 추천한 곳을 지금 덜 붐비는 순서로 보여드려요.</p>}
            {data && !rows.length && <p className="lead">이번 주 추천에는 사람 수를 알 수 있는 곳이 없어요.</p>}
            {!data && <p className="lead">AI 추천 목록을 지금 못 불러왔어요. 위에서 장소 이름으로 찾아 주세요.</p>}
            {data && rows.length > 0 && (
              <ul className="rows">
                {rows.map((p) => (
                  <PlaceRow key={p.match.place.name} match={p.match} result={p.result} note={`AI ${data.total}곳 중 ${p.ais}곳이 추천`} />
                ))}
              </ul>
            )}
          </div>
        </section>
        {data && unknown.length > 0 && (
          <section className="wrap section">
            <h2>추천은 받았지만 몇 명인지 몰라요</h2>
            <ul className="rows">
              {unknown.map((p) => (
                <li key={p.name} className="row">
                  <strong>{p.name}</strong>
                  <span className="num"><small>AI {data.total}곳 중 {p.ais}곳이 추천</small></span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {data && (
          <p className="wrap" style={{ fontSize: 14 }}>
            AI들이 실제로 한 답은 <a href={genrankUrl(q)}>GenRank.com에서 볼 수 있어요</a> ({weekLabel(data.week)}).
          </p>
        )}
      </main>
      <Foot week={data?.week} />
    </>
  );
}
