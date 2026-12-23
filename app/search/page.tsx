import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Foot } from '../../components/Foot.tsx';
import { PlaceRow } from '../../components/PlaceRow.tsx';
import { SearchBar } from '../../components/SearchBar.tsx';
import { exactMatch, hrefOf, partialMatches } from '../../lib/search.ts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '놀 곳 찾기', alternates: { canonical: '/' } };

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export default async function SearchPage({ searchParams }: Props) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? '').trim().slice(0, 40);
  if (!q) redirect('/');
  const exact = exactMatch(q);
  if (exact) redirect(hrefOf(exact.place, exact.from));
  const found = partialMatches(q);
  if (found.length === 1) redirect(hrefOf(found[0].place, found[0].from));

  return (
    <>
      <SearchBar value={q} />
      <main>
        {found.length > 0 ? (
          <section className="ground">
            <div className="wrap">
              <h1>어느 곳이에요?</h1>
              <ul className="rows">
                {found.map((m) => <PlaceRow key={m.place.name} match={m} />)}
              </ul>
            </div>
          </section>
        ) : (
          <section className="ground quiet">
            <div className="wrap live">
              <h1>{q}</h1>
              <div className="unknown" aria-hidden="true">?</div>
              <p className="big">몇 명인지 몰라요</p>
              <p>여기는 지금 사람 수를 알려주는 자료가 없어요. 짐작한 숫자는 보여드리지 않아요. 지금은 서울의 121곳에서만 볼 수 있어요.</p>
            </div>
          </section>
        )}
      </main>
      <Foot />
    </>
  );
}
