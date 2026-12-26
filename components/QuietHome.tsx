import Link from 'next/link';
import { askedShort, askedText, entityUrl, questionUrl, weekName } from '../lib/answers.ts';
import { crowdAt, hour, levelRank, type Crowd } from '../lib/crowd.ts';
import { doorsAt } from '../lib/doors.ts';
import { isBusy } from '../lib/findings.ts';
import { getAir } from '../lib/outing.ts';
import { getSaid } from '../lib/said.ts';
import { PLACES } from '../lib/places.ts';
import { nearbyFun, shortName, slugOf } from '../lib/search.ts';
import { getMap } from '../lib/seoul.ts';
import { Sources } from './Sources.tsx';
import { Meetings } from './Meetings.tsx';
import { Quiet } from './Quiet.tsx';
import type { Scene } from './Stage.tsx';

/** 하루 안에 가장 붐빌 때의 값 */
const peakOf = (crowd: Crowd) =>
  crowd.forecast.reduce<{ max: number; level: Crowd['level']; at: number | null }>((a, f) => (f.max > a.max ? f : a), { ...crowd, at: null });

const shutNow = (s: { name: string; crowd: Crowd }) => doorsAt(s.name, s.crowd.at).state === 'closed';

export async function QuietHome({ home }: { home?: boolean }) {
  const [found, spots] = await Promise.all([getSaid(), getMap()]);
  const crowds: Record<string, Crowd> = Object.fromEntries(spots.map((s) => [s.slug, s.crowd]));
  const scenes = (found?.said ?? [])
    .flatMap((s, i) => {
      const place = PLACES.find((p) => p.name === s.place)!;
      const crowd = crowds[slugOf(place)];
      if (!crowd) return [];
      const area = shortName(place);
      return [{
        id: `${i}`, ask: s.asked, slug: slugOf(place), name: s.spot ?? area, area, text: s.text, word: s.word, ai: s.ai,
        will: isBusy(peakOf(crowd).level), asked: askedText(s.asked), source: askedShort(s.asked), week: weekName(s.week), questionUrl: questionUrl(s.asked), entityUrl: s.entity ? entityUrl(s.entity) : undefined, crowd,
        near: nearbyFun(place, 20).filter((n) => n.km <= 4 && crowds[slugOf(n.place)]).map((n) => ({ slug: slugOf(n.place), name: shortName(n.place), km: n.km })),
      }];
    })
    // 지금 붐비는 곳, 그다음 오늘 가장 붐빌 곳부터. AI 말과 가장 다른 문장이 먼저 나온다.
    // 같은 단계면 짧은 문장이 먼저다. 지금 문 닫은 곳은 뒤로 보낸다.
    .sort((a, b) =>
      Number(shutNow(a)) - Number(shutNow(b)) ||
      levelRank(b.crowd.level) - levelRank(a.crowd.level) ||
      Number(b.will) - Number(a.will) ||
      Number(a.text.length > 70) - Number(b.text.length > 70) ||
      peakOf(b.crowd).max / b.crowd.max - peakOf(a.crowd).max / a.crowd.max,
    );

  // 첫 화면에서는 아래의 순서 상자가 못 불러온 까닭을 알린다.
  if (!scenes.length && home) return null;
  if (!scenes.length) {
    return (
      <section className="wrap list">
        <h2>{found ? '지금은 사람 수를 못 불러왔어요' : '지금은 AI 답을 못 불러왔어요'}</h2>
        <p>{found ? '서울시 자료가 잠깐 안 와요.' : 'GenRank.com 자료가 잠깐 안 와요.'} 조금 뒤에 <a href="/">다시 열어</a> 주세요. 그동안 <Link href="/map">서울 지도</Link>에서 장소를 찾을 수 있어요.</p>
      </section>
    );
  }

  const places = [...new Map(scenes.map((s) => [s.slug, s])).values()];
  const steps = [...new Set(places.flatMap((p) => p.crowd.forecast.map((f) => f.at)))].sort((a, b) => a - b);
  // 표에 적힌 단계와 어긋나지 않게 '여유'인 곳만 센다. 그 시각의 값이 없는 곳은 뺀다.
  const levelsAt = (at: number | null) => places.flatMap((p) => crowdAt(p.crowd, at)?.level ?? []);
  const notCalm = (at: number | null) => levelsAt(at).filter((l) => l !== '여유').length;
  const worst = steps.reduce<number | null>((a, at) => (notCalm(at) > notCalm(a) ? at : a), null);
  const known = levelsAt(worst).length;
  const calm = known - notCalm(worst);
  const latest = found!.weeks[0];
  const next = new Date(Date.parse(`${latest}T00:00:00Z`) + 7 * 86400e3).toISOString().slice(0, 10);
  // 새 주는 보통 일요일에 시작한다. 열흘이 넘도록 새 답이 없으면 못 받은 것으로 보고 그대로 알린다.
  const late = Date.now() - Date.parse(`${next}T00:00:00Z`) > 3 * 86400e3;
  const news = late ? `새 AI 답을 아직 못 받았어요. ${weekName(latest)}에 받아 둔 답을 보여드려요.` : `새로 나온 말 ${found!.fresh}개 (${weekName(latest)}). 다음 답은 ${weekName(next)}에 와요.`;

  return (
    <>
      {home && <Meetings crowds={crowds} now={Date.now()} />}
      <Quiet home={home} air={(await getAir(scenes.slice(0, 1)))[scenes[0].slug]} scenes={scenes} crowds={crowds} news={news} sources={<Sources slugs={places.map((p) => p.ask)} />} worst={worst} headline={
        <h2><span>AI가 조용하다던 {known}곳 중</span> <span>{worst === null ? '지금' : `${hour(worst).replace(' ', '\u00a0')}에`} 여유로운 곳은 {calm ? `${calm}곳` : '없어요'}</span></h2>
      } />
      <details className="wrap fold">
        <summary>이렇게 셌어요</summary>
        <p>
          덜 붐비는 때를 알려줄 뿐, 감기나 바이러스를 막아 준다는 뜻은 아니에요. 조용한지는 소리를 재지 않고 사람 수로만 봐요. 서울시가 정한 네 단계 중 ‘여유’인 곳만 여유로운 곳으로 셌고, ‘보통’은 세지 않았어요. 사람 수가 비슷해도 장소에 따라 단계가 달라요. 곳 수는 열 때마다 새로 세요.
          문장은 AI가 쓴 그대로이고, 출처는 GenRank.com이에요 ({weekName(found!.weeks.at(-1)!)}부터 {weekName(found!.weeks[0])}까지 측정).
        </p>
        <p className="more">GenRank.com 장소 정보: {places.map((p) => p.entityUrl && <span key={p.slug}><a className="src" href={p.entityUrl}>{p.name}</a> </span>)}</p>
      </details>
    </>
  );
}
