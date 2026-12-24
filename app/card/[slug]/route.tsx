import { cardImage } from '../../../lib/card.tsx';
import { crowdAt } from '../../../lib/crowd.ts';
import { getSaid } from '../../../lib/said.ts';
import { placeBySlug, slugOf } from '../../../lib/search.ts';
import { getMap } from '../../../lib/seoul.ts';
import { claimIn } from '../../../lib/stage.ts';

/** 대화방에 보내는 그림. AI가 한 말 위에 그 시각의 사람이 서 있다. 문장과 사람 수는 모두 서버가 가진 자료에서만 가져온다. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  let slug = '';
  try {
    slug = decodeURIComponent((await params).slug);
  } catch {
    // 주소가 깨졌으면 아래에서 없는 곳으로 처리한다.
  }
  const query = new URL(req.url).searchParams;
  const place = placeBySlug(slug);
  if (!place) return new Response('없는 곳이에요', { status: 404 });
  const [found, spots] = await Promise.all([getSaid(), getMap()]);
  const said = found?.said.filter((s) => s.place === place.name) ?? [];
  const quote = said.find((s) => claimIn(s.text, s.word) === query.get('word')) ?? said[0];
  const crowd = spots.find((s) => s.slug === slugOf(place))?.crowd;
  const at = query.has('at') ? Number(query.get('at')) : null;
  const value = crowd && crowdAt(crowd, at);
  if (!quote || !crowd || !value) return new Response('지금은 그림을 만들 값이 없어요', { status: 404 });
  return cardImage({ place, quote, crowd, value, at });
}
