'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Crowd } from '../lib/crowd.ts';
import { crowdAt } from '../lib/crowd.ts';
import { BODY, LEADING, NOBODY, overText, pileFor, phraseIn, SEAT_AT, seatsFor, signFor, stepAside, unitOf } from '../lib/cover.ts';

/** AI의 말 위에 그 시각의 사람들이 선다. 여유로운 때에는 비켜나서 말이 읽힌다. */
export function Scene({ text, word, crowd, at, lean }: { text: string; word: string; crowd: Crowd; at: number | null; /** 사람들이 쏟아진 쪽. 오른쪽이 1, 왼쪽이 -1, 아직이면 0 */ lean: number }) {
  const { sign, over, unit, pile } = useMemo(() => {
    const sign = signFor(phraseIn(text, word));
    const over = overText(sign);
    return { sign, over, unit: unitOf(crowd, over), pile: pileFor(sign) };
  }, [text, word, crowd]);
  const value = crowdAt(crowd, at)!;
  const count = Math.round((value.min || value.max) / unit);
  // 첫 HTML부터 사람이 서 있어야, 화면을 열자마자 무엇을 보는지 안다.
  const [standing, setStanding] = useState(() => stepAside(NOBODY, seatsFor(value.level, count, over)));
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
      {standing.map((seat, who) => {
        const from = seat < 0 ? (last.current[who] < 0 ? who : last.current[who]) : seat;
        // 기울이면 글자 밖의 사람은 그쪽 아래로 쏟아져 쌓이고, 나가는 사람도 그쪽으로 나간다.
        const poured = lean !== 0 && (seat < 0 || !over[seat]);
        const at = poured ? pile[who] : SEAT_AT[from];
        const side = lean < 0 ? 100 - at.x : at.x;
        const x = seat < 0 ? (lean || (at.x < 50 ? -1 : 1)) * 62 + 50 : poured ? side : at.x;
        return (
          <i
            key={who} className={seat < 0 ? 'out' : undefined}
            style={{ width: `${BODY.w}cqw`, height: `${BODY.h}cqw`, transform: `translate(${(x - BODY.w / 2).toFixed(2)}cqw, ${(at.y - BODY.h).toFixed(2)}cqw)${poured ? ` rotate(${-lean * (6 + (who % 4) * 5)}deg)` : ''}`, zIndex: Math.round(at.y), transitionDelay: `${(who * 37) % 260}ms` }}
          />
        );
      })}
    </div>
  );
}
