'use client';

import { useState } from 'react';
import { about, clock, hour, LEVEL_TEXT, type Forecast, type Level, type Live } from '../lib/crowd.ts';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

const WILL_BE: Record<Level, string> = { 여유: '여유로울', 보통: '보통일', '약간 붐빔': '약간 붐빌', 붐빔: '붐빌' };

/** 지금과 앞으로 12시간. 막대를 누르면 위의 큰 숫자가 그 시각 값으로 바뀐다. */
export function Hours({ live }: { live: Pick<Live, 'level' | 'min' | 'max' | 'at' | 'forecast' | 'replaced'> }) {
  const [i, setI] = useState(0);
  const bars: (Forecast | typeof live)[] = [live, ...live.forecast];
  const top = Math.max(...bars.map((b) => b.max), 1);
  const on = bars[i];
  return (
    <div className="hours">
      <p className="big" aria-live="polite">
        {i === 0 ? (live.min ? `${about(live)} 있어요` : `${about(live)}예요`) : <>{hour(on.at)}엔 <span>{about(on)}</span></>}
      </p>
      <p>
        {i === 0
          ? `${LEVEL_TEXT[live.level]}. ${clock(live.at)}에 잰 추정값이에요.${live.replaced ? ' 서울시가 빈 값을 채워 넣은 숫자예요.' : ''}`
          : `${WILL_BE[on.level]} 거라고 서울시가 예측해요.`}
      </p>
      {live.forecast.length > 0 && (
        <div className="bars" role="group" aria-label="시간대별 사람 수">
          {bars.map((b, n) => (
            <button
              key={n} type="button" aria-pressed={n === i} onClick={() => setI(n)} onMouseEnter={() => setI(n)} onFocus={() => setI(n)}
              aria-label={`${n ? hour(b.at) : '지금'} ${about(b)}, ${b.level}`}
            >
              <span className={LEVEL_CLASS[b.level]} style={{ height: `${Math.max(3, (b.max / top) * 100)}%` }} />
              <small>{n === 0 ? '지금' : n % 3 === 0 ? hour(b.at).replace(/^(오전|오후) /, '') : ''}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
