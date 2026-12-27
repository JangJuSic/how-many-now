'use client';

import { useRef, useState, type ReactNode } from 'react';
import type { Air } from '../lib/air.ts';
import { clock, crowdAt, hour, people, type Crowd, type Level, type Range } from '../lib/crowd.ts';
import { Stage, type Scene } from './Stage.tsx';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

/** 표에 먼저 보이는 줄 수 */
const SHORT = 6;

export function Quiet({ home, scenes, crowds, news, worst, headline, air, sources }: { home?: boolean; scenes: Scene[]; crowds: Record<string, Crowd>; news: string; /** 곳 수를 센 답의 GenRank 질문 */ sources: ReactNode; /** 가장 많은 곳이 붐비는 시각 */ worst: number | null; headline: ReactNode; /** 처음 보이는 곳의 지금 먼지와 날씨 */ air?: Air }) {
  const [i, setI] = useState(0);
  const [all, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const show = (n: number) => {
    setI(n);
    top.current?.scrollIntoView({ block: 'start' });
  };
  // 표에는 사람 수를 재는 구역마다 한 줄만 둔다. 위의 곳 수와 같다.
  const firsts = scenes.map((s, n) => ({ s, n })).filter(({ s }, n, all) => all.findIndex((x) => x.s.slug === s.slug) === n);
  const notes = <><p className="news">{home && '장소를 누르면 그림이 그곳으로 바뀌어요. '}{news}</p><p className="news">{sources}</p></>;
  return (
    <div className={home ? 'nowhome' : undefined}>
      {home && headline}
      <div className="wrap" ref={top}>
        <Stage first={home} key={scenes[i].id} scene={scenes[i]} crowds={crowds} air={i === 0 ? air : undefined} onNext={() => show((i + 1) % scenes.length)} />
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
                <tr key={s.id} hidden={!all && row >= SHORT} aria-current={s.slug === scenes[i].slug || undefined}>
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
        {home && notes}
      </section>
    </div>
  );
}

const Cell = ({ value }: { value: Range & { level: Level } }) => <td><b>{people(value.min || value.max)}</b><small><i className={LEVEL_CLASS[value.level]} />{value.level}</small></td>;
