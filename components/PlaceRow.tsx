import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { clock, people, type LiveResult } from '../lib/crowd.ts';
import { getLive } from '../lib/seoul.ts';
import { hrefOf, shortName, type Match } from '../lib/search.ts';

export function LiveNumber({ result }: { result: LiveResult }) {
  if (!result.ok) {
    return (
      <span className="num">
        {result.reason === 'old' ? '새 값이 없어요' : '지금은 못 불러왔어요'}
      </span>
    );
  }
  const { live } = result;
  return (
    <span className="num">
      약 {people(live.min)}
      <small>{live.level}, {clock(live.at)}</small>
    </span>
  );
}

async function Number({ match }: { match: Match }) {
  return <LiveNumber result={await getLive(match.place)} />;
}

export function PlaceRow({ match, note, result }: { match: Match; note?: ReactNode; result?: LiveResult }) {
  const area = match.from ? `${shortName(match.place)} 일대 값이에요` : undefined;
  return (
    <li>
      <Link href={hrefOf(match.place, match.from)} prefetch={false}>
        <span>
          <strong>{match.from ?? shortName(match.place)}</strong>
          {note && <small>{note}</small>}
          {area && <small>{area}</small>}
        </span>
        {result ? (
          <LiveNumber result={result} />
        ) : (
          <Suspense fallback={<span className="num">불러오는 중</span>}>
            <Number match={match} />
          </Suspense>
        )}
      </Link>
    </li>
  );
}
