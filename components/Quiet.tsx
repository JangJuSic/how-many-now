'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { about, clock, crowdAt, hour, people, type Crowd } from '../lib/crowd.ts';
import { calmHours } from '../lib/calm.ts';
import { useMeetings } from './promises.ts';
import { Said } from './Said.tsx';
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

export function Quiet({ scenes, crowds, now, news, children }: { scenes: Scene[]; crowds: Record<string, Crowd>; now: number; news: string; children?: ReactNode }) {
  const [i, setI] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const show = (n: number) => {
    setI(n);
    top.current?.scrollIntoView({ block: 'start' });
  };
  // 목록에는 장소마다 한 문장만 둔다.
  const firsts = scenes.map((s, n) => ({ s, n })).filter(({ s }, n, all) => all.findIndex((x) => x.s.name === s.name) === n);
  return (
    <>
      <Meetings crowds={crowds} now={now} />
      <div className="wrap" ref={top}>
        <Stage key={scenes[i].id} scene={scenes[i]} crowds={crowds} onNext={() => show((i + 1) % scenes.length)} />
      </div>
      {children}
      <section className="wrap list">
        <h2>장소마다 확인하기</h2>
        <p className="more">{news}</p>
        <ul className="rows said">
          {firsts.map(({ s, n }) => (
            <li key={s.id}>
              <button type="button" aria-current={s.name === scenes[i].name || undefined} onClick={() => show(n)}>
                <i className={LEVEL_CLASS[s.crowd.level]} />
                <span>
                  <span className="first"><strong>{s.name}</strong><b>{about(s.crowd)}</b></span>
                  <q><Said scene={s} /></q>
                  <small>{clock(s.crowd.at)}에 잰 값. {calmHours(s.crowd)}</small>
                </span>
              </button>
              <p className="why"><a href={s.questionUrl}>GenRank.com, {s.ai}의 답 <span className="wk">({s.week})</span></a></p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
