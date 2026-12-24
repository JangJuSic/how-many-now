'use client';

import Link from 'next/link';
import { about, crowdAt, hour, people, type Crowd } from '../lib/crowd.ts';
import { useMeetings } from './promises.ts';

/** 담아 둔 약속마다 담을 때와 지금의 예측을 견준다. */
export function Meetings({ crowds, now }: { crowds: Record<string, Crowd>; now: number }) {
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
