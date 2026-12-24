import Link from 'next/link';
import { askedText, entityUrl, questionUrl, weekName, withTime } from '../lib/answers.ts';
import { crowdAt, hour, levelRank, type Crowd } from '../lib/crowd.ts';
import { isBusy } from '../lib/findings.ts';
import { getSaid } from '../lib/said.ts';
import { PLACES } from '../lib/places.ts';
import { nearbyFun, shortName, slugOf } from '../lib/search.ts';
import { getMap } from '../lib/seoul.ts';
import { askedBy, askedFirst, type Who } from '../lib/who.ts';
import { Quiet } from './Quiet.tsx';
import type { Scene } from './Stage.tsx';

/** 하루 안에 가장 붐빌 때의 값 */
const peakOf = (crowd: Crowd) =>
  crowd.forecast.reduce<{ max: number; level: Crowd['level']; at: number | null }>((a, f) => (f.max > a.max ? f : a), { ...crowd, at: null });

export async function QuietHome({ who }: { who: Who }) {
  const [found, spots] = await Promise.all([getSaid(), getMap()]);
  const crowds: Record<string, Crowd> = Object.fromEntries(spots.map((s) => [s.slug, s.crowd]));
  const scenes = (found?.said ?? [])
    .filter((s) => askedBy(who, s.asked))
    .flatMap((s, i) => {
      const place = PLACES.find((p) => p.name === s.place)!;
      const crowd = crowds[slugOf(place)];
      if (!crowd) return [];
      const area = shortName(place);
      return [{
        id: `${i}`, slug: slugOf(place), name: s.spot ?? area, area, text: s.text, word: s.word, ai: s.ai,
        first: askedFirst(who, s.asked), will: isBusy(peakOf(crowd).level), asked: askedText(s.asked), week: weekName(s.week), questionUrl: questionUrl(s.asked), entityUrl: s.entity && entityUrl(s.entity), crowd,
        near: nearbyFun(place, 20).filter((n) => n.km <= 4 && crowds[slugOf(n.place)]).map((n) => ({ slug: slugOf(n.place), name: shortName(n.place), km: n.km })),
      }];
    })
    // 지금 붐비는 곳, 그다음 오늘 가장 붐빌 곳부터. AI 말과 가장 다른 문장이 먼저 나온다.
    // 같은 단계면 고른 외출에 꼭 맞는 질문의 답과 짧은 문장이 먼저다.
    .sort((a, b) =>
      levelRank(b.crowd.level) - levelRank(a.crowd.level) ||
      Number(b.will) - Number(a.will) ||
      a.first - b.first ||
      Number(a.text.length > 70) - Number(b.text.length > 70) ||
      peakOf(b.crowd).max / b.crowd.max - peakOf(a.crowd).max / a.crowd.max,
    );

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
  const busyAt = (at: number | null) => places.filter((p) => { const v = crowdAt(p.crowd, at); return v && isBusy(v.level); }).length;
  const worst = steps.reduce<number | null>((a, at) => (busyAt(at) > busyAt(a) ? at : a), null);
  const timed = withTime(found!.said);
  const latest = found!.weeks[0];
  const next = new Date(Date.parse(`${latest}T00:00:00Z`) + 7 * 86400e3).toISOString().slice(0, 10);
  // 새 주는 보통 일요일에 시작한다. 열흘이 넘도록 새 답이 없으면 못 받은 것으로 보고 그대로 알린다.
  const late = Date.now() - Date.parse(`${next}T00:00:00Z`) > 3 * 86400e3;
  const news = late ? `새 AI 답을 아직 못 받았어요. ${weekName(latest)}에 받아 둔 답을 보여드려요.` : `${weekName(latest)}에 새로 나온 문장이 ${found!.fresh}개예요. 다음 답은 ${weekName(next)}에 들어와요.`;

  return (
    <>
      {busyAt(worst) > 0 && (
        <div className="wrap finding">
          <p>AI가 조용하다던 {busyAt(worst) === places.length ? <><b>{places.length}곳 모두</b> </> : <>{places.length}곳 중 <b>{busyAt(worst)}곳</b>이 </>}{worst === null ? '지금 붐벼요' : <>{hour(worst)}엔 붐벼요 <small>서울시 예측</small></>} <a href="#how">근거</a></p>
        </div>
      )}
      <Quiet scenes={scenes} crowds={crowds} now={Date.now()} news={news}>
        <section className="wrap list">
          <h2>{timed * 5 < found!.said.length ? 'AI는 언제 가야 하는지 거의 말하지 않아요' : 'AI가 쓴 문장을 세어 봤어요'}</h2>
          <p className="fact">
            AI들의 답 {found!.answers.toLocaleString('ko-KR')}개에서 서울의 놀 곳이 조용하거나 여유롭다고 쓴 문장을 <b>{found!.said.length}개</b> 찾았어요.
            {' '}언제 가면 되는지까지 말한 문장은 <b>{timed}개</b>예요.
          </p>
        </section>
      </Quiet>
      <section className="wrap list" id="how">
        <h2>이렇게 셌어요</h2>
        <p className="more">
          조용한지는 소리를 재지 않고 사람 수로만 봐요. 서울시가 정한 네 단계 중 ‘여유’일 때 AI 말과 맞는다고 하고, ‘약간 붐빔’부터 붐비는 곳으로 셌어요. 단계는 서울시가 알려준 그대로 써요. 사람 수가 비슷해도 장소에 따라 단계가 달라요. 위의 곳 수는 고른 외출에 맞는 질문만 세고, 열 때마다 새로 세요.
          문장은 AI가 쓴 그대로이고, 출처는 GenRank.com이에요 ({weekName(found!.weeks.at(-1)!)}부터 {weekName(found!.weeks[0])}까지 측정).
        </p>
      </section>
    </>
  );
}
