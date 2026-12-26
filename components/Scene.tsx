'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Crowd } from '../lib/crowd.ts';
import { crowdAt } from '../lib/crowd.ts';
import { BODY, LEADING, missingIn, NOBODY, overText, phraseIn, SEAT_AT, seatsFor, signFor, stepAside, unitOf } from '../lib/cover.ts';

/** AI의 말 위에 그 시각의 사람들이 선다. 여유로운 때에는 비켜나서 말이 읽힌다. */
export function Scene({ text, word, crowd, at, entered }: { text: string; word: string; crowd: Crowd; at: number | null; entered: boolean }) {
  const { sign, over, unit } = useMemo(() => {
    const sign = signFor(phraseIn(text, word));
    const over = overText(sign);
    return { sign, over, unit: unitOf(crowd, over) };
  }, [text, word, crowd]);
  const value = crowdAt(crowd, at)!;
  const missing = missingIn(value);
  const count = entered ? Math.round((value.min || value.max) / unit) : 0;
  const [standing, setStanding] = useState(NOBODY);
  // 나간 사람은 마지막에 서 있던 자리 쪽 끝으로 걸어 나간다.
  const last = useRef(NOBODY);
  useEffect(() => {
    setStanding((now) => {
      last.current = now.map((seat, who) => (seat < 0 ? last.current[who] : seat));
      return stepAside(now, seatsFor(value.level, count, over));
    });
  }, [value.level, count, over]);

  return (
    <div className="says" aria-hidden="true">
      <p style={{ fontSize: `${sign.size}cqw`, lineHeight: LEADING }}>{sign.lines.map((l) => <span key={l}>{l}</span>)}</p>
      {missing && <b key={missing} style={{ bottom: `${50 + sign.h / 2 + 1}%`, left: `${50 - sign.w / 2 - 1}%` }}>{missing}</b>}
      {standing.map((seat, who) => {
        const at = SEAT_AT[seat < 0 ? (last.current[who] < 0 ? who : last.current[who]) : seat];
        const x = seat < 0 ? (at.x < 50 ? -12 : 112) : at.x;
        return (
          <i
            key={who} className={seat < 0 ? 'out' : undefined}
            style={{ width: `${BODY.w}cqw`, height: `${BODY.h}cqw`, transform: `translate(${(x - BODY.w / 2).toFixed(2)}cqw, ${(at.y - BODY.h).toFixed(2)}cqw)`, zIndex: Math.round(at.y), transitionDelay: `${(who * 37) % 260}ms` }}
          />
        );
      })}
    </div>
  );
}
