import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Foot } from '../../../components/Foot.tsx';
import { SearchBar } from '../../../components/SearchBar.tsx';
import { Seoul, SeoulWaiting } from '../../../components/Seoul.tsx';
import { Soon } from '../../../components/Soon.tsx';
import { Why } from '../../../components/Why.tsx';
import { genrankUrl, getPicks } from '../../../lib/genrank.ts';
import { QUESTIONS, weekLabel } from '../../../lib/questions.ts';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ key: string }> };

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

export default async function GoPage({ params }: Props) {
  const q = await find(params);
  if (!q) notFound();
  const data = await getPicks(q);
  const unknown = (data?.picks ?? []).filter((p) => !p.match).slice(0, 8);

  return (
    <>
      <SearchBar title={q.title} />
      <main>
        {!data && (
          <p className="wrap notice">AI 추천 목록을 지금 못 불러왔어요. 대신 서울의 놀 곳 전체를 보여드려요.</p>
        )}
        <Soon view={Seoul({ start: data ? q.key : undefined })} fallback={<SeoulWaiting />} />
        {data && (
          <section className="wrap section">
            {unknown.length > 0 && (
              <>
                <h2>추천은 받았지만 몇 명인지 몰라요</h2>
                <ul className="rows">
                  {unknown.map((p) => (
                    <li key={p.name} className="row">
                      <strong>{p.name}</strong>
                      <Why name={p.name} reasons={[{ key: q.key, chip: q.chip, url: genrankUrl(q), total: data.total, ais: p.ais }]} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="more">
              AI들이 실제로 한 답은 <a href={genrankUrl(q)}>GenRank.com에서 볼 수 있어요</a> ({weekLabel(data.week)}).
            </p>
          </section>
        )}
      </main>
      <Foot week={data?.week} map />
    </>
  );
}
