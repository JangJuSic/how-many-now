'use client';

import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Air } from '../lib/air.ts';
import { crowdOf } from '../lib/board.ts';
import { clock, crowdAt, hour, people, type Crowd, type Level, type Range } from '../lib/crowd.ts';
import { PLACES } from '../lib/places.ts';
import { slugOf } from '../lib/search.ts';
import { spotOf } from '../lib/spots.ts';
import { nearOf } from '../lib/stage.ts';
import type { App } from './screens/app.ts';
import { AppContext } from './screens/context.ts';
import { FIND_NOW, NowFind } from './screens/NowFind.tsx';
import { Stage, type Scene } from './Stage.tsx';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

/** 표에 먼저 보이는 줄 수 */
const SHORT = 6;

/** AI의 말이 없는 곳의 그림. 지어낸 말 대신 장소 이름을 세운다. */
function silentScene(app: App, name: string, crowds: Record<string, Crowd>): Scene | undefined {
  const spot = spotOf(name)!;
  const crowd = crowdOf(app.board, spot);
  if (!crowd) return undefined;
  return {
    id: `spot-${name}`, silent: true, slug: spot.slug, name, spot: name, door: spot.door, area: spot.zone ?? name, text: name, word: name,
    ai: '', ask: '', asked: '', source: '', week: '', questionUrl: '', crowd: { ...crowd, at: app.board.measured ?? crowd.at },
    near: nearOf(PLACES.find((p) => slugOf(p) === spot.slug)!, crowds),
  };
}

export function Quiet({ home, scenes, crowds, news, worst, headline, air, sources }: { home?: boolean; scenes: Scene[]; crowds: Record<string, Crowd>; news: string; /** 곳 수를 센 답의 GenRank 질문 */ sources: ReactNode; /** 가장 많은 곳이 붐비는 시각 */ worst: number | null; headline: ReactNode; /** 처음 보이는 곳의 지금 먼지와 날씨 */ air?: Air }) {
  const app = useContext(AppContext);
  const [i, setI] = useState(0);
  /** 검색이나 다른 화면에서 고른, 표에 없는 곳 */
  const [other, setOther] = useState<string>();
  const [all, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const show = (n: number) => {
    setI(n);
    setOther(undefined);
    if (scenes[n].spot) app?.look(scenes[n].spot);
    top.current?.scrollIntoView({ block: 'start' });
  };
  const board = app?.board;
  const found = useMemo(() => (other && app ? silentScene(app, other, crowds) : undefined), [other, board, crowds]);
  const scene = found ?? scenes[i] ?? scenes[0];
  // 다른 화면에서 장소를 바꾸면 이 그림도 그곳으로 바뀐다. 처음에는 가장 붐비는 곳을 그대로 둔다.
  const look = app?.spot.name;
  const last = useRef(look);
  useEffect(() => {
    if (!look || look === last.current) return;
    last.current = look;
    if (scene.spot === look) return;
    const n = scenes.findIndex((s) => s.spot === look);
    if (n >= 0) setI(n);
    setOther(n < 0 ? look : undefined);
  }, [look, scene.spot, scenes]);
  // 표에는 사람 수를 재는 구역마다 한 줄만 둔다. 위의 곳 수와 같다.
  const firsts = scenes.map((s, n) => ({ s, n })).filter(({ s }, n, all) => all.findIndex((x) => x.s.slug === s.slug) === n);
  const notes = <><p className="news">{home && '장소를 누르면 그림이 그곳으로 바뀌어요. '}{news}</p><p className="news">{sources}</p></>;
  return (
    <div className={home ? 'nowhome' : undefined}>
      {home && <NowFind onPick={(spot) => { const n = scenes.findIndex((s) => s.spot === spot.name); if (n >= 0) return show(n); setOther(spot.name); app?.look(spot.name); top.current?.scrollIntoView({ block: 'start' }); }} />}
      {home && headline}
      <div className="wrap" ref={top}>
        <Stage first={home} key={scene.id} scene={scene} crowds={crowds} air={scene === scenes[0] ? air : undefined} onNext={() => show(found ? 0 : (i + 1) % scenes.length)} />
      </div>
      <section className="wrap list">
        {!home && headline}
        {!home && notes}
        <table className="places">
          <thead><tr><th scope="col">장소</th><th scope="col">지금<small>{clock(firsts[0].s.crowd.at)}</small></th><th scope="col">{worst === null ? '예측' : hour(worst)}<small>예측</small></th></tr></thead>
          <tbody>
            {firsts.map(({ s, n }, row) => {
              const then = worst === null ? undefined : crowdAt(s.crowd, worst);
              return (
                <tr key={s.id} hidden={!all && row >= SHORT} aria-current={s.slug === scene.slug || undefined}>
                  <th scope="row">
                    <button type="button" onClick={() => show(n)}>{s.name}{s.name !== s.area && <small>{s.area} 일대</small>}</button>
                    <a className="src" href={s.questionUrl}>GenRank.com “{s.source}”</a> <span className="wk">({s.week})</span>
                  </th>
                  <Cell value={s.crowd} />
                  {then ? <Cell value={then} /> : <td>모름</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!all && firsts.length > SHORT && <button type="button" className="plain" onClick={() => setAll(true)}>{firsts.length}곳 모두 보기</button>}
        {home && app && <button type="button" className="plain" onClick={() => document.getElementById(FIND_NOW)?.focus()}>여기 없는 곳은 검색하기</button>}
        {home && notes}
      </section>
    </div>
  );
}

const Cell = ({ value }: { value: Range & { level: Level } }) => <td><b>{people(value.min || value.max)}</b><small><i className={LEVEL_CLASS[value.level]} />{value.level}</small></td>;
