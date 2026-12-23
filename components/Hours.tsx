'use client';

import { useEffect, useState } from 'react';
import { about, clock, hour, LEVEL_TEXT, type Forecast, type Level, type Live } from '../lib/crowd.ts';
import { mapUrl } from './Why.tsx';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

const WILL_BE: Record<Level, string> = { 여유: '여유로울', 보통: '보통일', '약간 붐빔': '약간 붐빌', 붐빔: '붐빌' };

/** 고른 시각의 값을 친구에게 보낸다. 받는 사람은 쓰는 사람이 직접 고른다. */
function Share({ text }: { text: string }) {
  const [copied, setCopied] = useState('');
  useEffect(() => setCopied(''), [text]);
  const send = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setCopied('복사했어요. 대화방에 붙여 넣으세요');
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) setCopied('보내지 못했어요');
    }
  };
  return <button type="button" onClick={send}>{copied || '친구에게 보내기'}</button>;
}

/** 지금과 앞으로 12시간. 막대를 누르면 위의 큰 숫자가 그 시각 값으로 바뀐다. */
export function Hours({ live, name }: { name: string; live: Pick<Live, 'level' | 'min' | 'max' | 'at' | 'forecast' | 'replaced'> }) {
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
      {live.forecast.length > 0 && <p className="more">막대를 눌러 만날 시각을 고르세요.</p>}
      <div className="actions">
        <Share
          text={i === 0
            ? `${name}, 지금 ${about(live)}. ${LEVEL_TEXT[live.level]}. (${clock(live.at)}에 잰 추정값)`
            : `${hour(on.at)}에 ${name}에서 볼까? 그때 ${about(on)}, ${WILL_BE[on.level]} 거래. (서울시 예측)`}
        />
        <a href={mapUrl(name)} target="_blank" rel="noreferrer">가는 길 보기</a>
      </div>
    </div>
  );
}
