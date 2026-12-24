'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { about, clock, crowdAt, hour, people, type Crowd, type Level, type Range } from '../lib/crowd.ts';
import { useMeetings } from './promises.ts';
import { Stage, type Scene } from './Stage.tsx';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

function Meetings({ crowds, now }: { crowds: Record<string, Crowd>; now: number }) {
  const { list, toggle } = useMeetings();
  const ahead = list.filter((m) => m.at > now - 60 * 60 * 1000);
  if (!ahead.length) return null;
  return (
    <section className="wrap kept">
      <h2>담아 둔 약속</h2>
      <ul className="rows">
        {ahead.map((m) => {
          const crowd = crowds[m.slug];
          const value = crowd && (m.at <= now ? crowd : crowdAt(crowd, m.at));
          const diff = value ? (value.min || value.max) - m.seen : 0;
          return (
            <li key={`${m.slug} ${m.at}`} className="row">
              <span>
                <strong><Link href={`/place/${encodeURIComponent(m.slug)}?at=${m.at}`} prefetch={false}>{hour(m.at)}, {m.name}</Link></strong>
                <small>
                  {!value ? '이 시각의 새 예측이 아직 없어요' : diff === 0 ? '담을 때와 예측이 같아요' : `담을 때보다 ${people(Math.abs(diff))} ${diff > 0 ? '늘었어요' : '줄었어요'}`}
                  {value && m.level && m.level !== value.level && ` (${m.level}에서 ${value.level}${value.level === '여유' ? '로' : '으로'})`}
                </small>
              </span>
              <span className="num">{value && <>{about(value)}<small>{value.level}</small></>}
                <button type="button" className="drop" onClick={() => toggle(m)}>지우기</button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 표에 먼저 보이는 줄 수 */
const SHORT = 6;

export function Quiet({ scenes, crowds, now, news, worst, headline, children }: { scenes: Scene[]; crowds: Record<string, Crowd>; now: number; news: string; /** 가장 많은 곳이 붐비는 시각 */ worst: number | null; headline: ReactNode; children?: ReactNode }) {
  const [i, setI] = useState(0);
  const [all, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const show = (n: number) => {
    setI(n);
    top.current?.scrollIntoView({ block: 'start' });
  };
  // 표에는 사람 수를 재는 구역마다 한 줄만 둔다. 위의 곳 수와 같다.
  const firsts = scenes.map((s, n) => ({ s, n })).filter(({ s }, n, all) => all.findIndex((x) => x.s.slug === s.slug) === n);
  return (
    <>
      <Meetings crowds={crowds} now={now} />
      <div className="wrap" ref={top}>
        <Stage key={scenes[i].id} scene={scenes[i]} crowds={crowds} onNext={() => show((i + 1) % scenes.length)} />
      </div>
      <section className="wrap list">
        {headline}
        <table className="places">
          <thead><tr><th scope="col">장소</th><th scope="col">지금<small>{clock(firsts[0].s.crowd.at)}</small></th><th scope="col">{worst === null ? '예측' : hour(worst)}<small>예측</small></th></tr></thead>
          <tbody>
            {firsts.map(({ s, n }, row) => {
              const then = worst === null ? undefined : crowdAt(s.crowd, worst);
              return (
                <tr key={s.id} hidden={!all && row >= SHORT} aria-current={s.slug === scenes[i].slug || undefined}>
                  <th scope="row">
                    <button type="button" onClick={() => show(n)}>{s.name}{s.name !== s.area && <small>{s.area} 일대</small>}</button>
                    <a href={s.questionUrl}>GenRank.com 원문 <span className="wk">({s.week})</span></a>
                  </th>
                  <Cell value={s.crowd} />
                  {then ? <Cell value={then} /> : <td>모름</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!all && firsts.length > SHORT && <button type="button" className="plain" onClick={() => setAll(true)}>{firsts.length}곳 모두 보기</button>}
        <p className="more">장소를 누르면 위 그림이 그곳으로 바뀌어요. {news}</p>
      </section>
      {children}
    </>
  );
}

const Cell = ({ value }: { value: Range & { level: Level } }) => <td><b>{people(value.min || value.max)}</b><small><i className={LEVEL_CLASS[value.level]} />{value.level}</small></td>;
