import { useEffect, useMemo, useRef, useState } from 'react';
import { isShut, mostOf, peakOf, sayAt, valueAt, type At } from '../../lib/board.ts';
import { clip } from '../../lib/paper.ts';
import type { App } from './app.ts';
import { AirStrip, count, Origin } from './parts.tsx';
import css from './screens.module.css';

const COLS = 14;
const UNITS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const SHADES = ['#a3d0b2', '#c3e2cd', '#93c5a4', '#d0e8d8', '#b3d9c0', '#86bb99'];

/** 줄을 선 사람들. 같은 수면 늘 같은 그림이 나오도록 정해진 차례로 흩는다. */
function Figures({ n }: { n: number }) {
  const people = useMemo(() => {
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: n }, (_, i) => {
      const fill = SHADES[Math.floor(next() * SHADES.length)];
      const x = (i % COLS) * 30 + next() * 5 - 2.5;
      const r = 6 + next() * 1.6;
      const h = next() * 3;
      return <g key={i} fill={fill} transform={`translate(${x.toFixed(1)} ${Math.floor(i / COLS) * 34})`}><circle cx="15" cy={(8 + h).toFixed(1)} r={r.toFixed(1)} /><path d={`M3 34c0-${(12 - h / 2).toFixed(1)} 4-16 12-16s12 5 12 16z`} /></g>;
    });
  }, [n]);
  return <svg viewBox={`0 0 ${COLS * 30} ${Math.max(1, Math.ceil(n / COLS)) * 34}`} aria-hidden="true">{people}</svg>;
}

/** 그 시각에 있을 사람들을 화면을 내려 지나간다. */
export function CrowdScreen({ app, shown }: { app: App; shown: boolean }) {
  const { board, spot } = app;
  // 고른 시각은 장소를 바꿔도 남는다. 고르기 전에는 가장 많은 때를 본다.
  const [picked, setPicked] = useState<At>();
  const peak = peakOf(board, spot);
  const at = picked !== undefined && valueAt(board, spot, picked) ? picked : peak;
  const value = valueAt(board, spot, at);
  const most = valueAt(board, spot, peak);
  const total = value?.max ?? 0;
  const each = UNITS.find((u) => mostOf(board, spot) / u <= 450) ?? 10_000;
  const figures = Math.round(total / each);
  const crowd = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(0);

  useEffect(() => {
    if (!shown) return;
    const read = () => {
      const box = crowd.current?.getBoundingClientRect();
      if (box) setPassed(window.scrollY < 4 || !box.height ? 0 : Math.max(0, Math.min(total, Math.round(((window.innerHeight * 0.75 - box.top) / box.height) * total))));
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, [shown, total, figures]);

  const told = board.told[spot.name];
  // 큰 글자에는 말이 끊기는 곳까지만 쓴다.
  const quote = told && `${told.claim}${clip(told.text, told.claim, 14).tail.replace(/^(?=[^\s,.…])/, ' ').split(/[,.(…]/)[0].trimEnd()}`;
  const when = sayAt(board, at);
  const top = () => window.scrollTo(0, 0);
  return (
    <>
      <div className={css.in}>
        <p className={css.who}>{told ? <>{told.ai}의 말 <Origin url={told.url}>GenRank 원문</Origin></> : spot.kind}</p>
        <h1 className={css.loud}>{quote ? `“${quote}”` : <>{spot.name}{value && <><br />최대 {count(total)}</>}</>}</h1>
        <div className={css.two}>
          <button type="button" className={css.ask} aria-haspopup="dialog" onClick={() => app.askPlace({ title: '어디를 볼까요?', current: spot.name, at: (s) => (picked !== undefined && valueAt(board, s, picked) ? picked : peakOf(board, s)), done: (n) => { app.look(n); top(); } })}>{spot.name}</button>
          {value && <button type="button" className={css.ask} aria-haspopup="dialog" onClick={() => app.askTime(spot.name, at, (t) => { setPicked(t); top(); })}>{at ? `${when}에` : '지금'} 가면</button>}
        </div>
        {!board.state && <AirStrip app={app} spot={spot} at={at} />}
        <p className={css.lead}>{value ? <>사람 그림 하나가 {each}명이에요.<br />아래로 내려서 지나가 보세요.</> : board.state === 'waiting' ? '사람 수를 받고 있어요.' : board.state ? '서울시 사람 수가 잠깐 안 와요. 조금 뒤에 다시 열어 주세요.' : '이곳의 사람 수를 못 불러왔어요. 다른 곳을 골라 보세요.'}</p>
      </div>
      {value && (
        <>
          <p className={css.passed}><span>지나친 사람</span><b>{count(passed)}</b></p>
          <div className={css.people} ref={crowd}>
            <Figures n={figures} />
            {[1, 2, 3, 4].map((i) => i * each * 100).filter((m) => m < total - each * 30).map((m) => <span key={m} style={{ top: `${(m / each / COLS / Math.ceil(figures / COLS)) * 100}%` }}>{count(m)}</span>)}
          </div>
          <div className={css.in}>
            <p className={css.me}><svg viewBox="0 0 30 34" aria-hidden="true"><circle cx="15" cy="9" r="7" /><path d="M2 34c0-11 5-16 13-16s13 5 13 16z" /></svg><span>{at ? `${when}에` : '지금'} 가면 나는 {(total + 1).toLocaleString('ko-KR')}번째 사람</span></p>
            <p className={css.lead}>{isShut(board, spot, at) ? '이때는 문을 닫아요. ' : `서울시 단계로는 ‘${value.level}’. `}{peak === at ? '볼 수 있는 때 가운데 가장 많아요.' : `가장 많은 때는 ${sayAt(board, peak)}, ${count(most!.max)}이에요.`}</p>
            <p className={css.src}>서울시가 추정한 사람 수 가운데 많게 잡은 값이에요.{spot.zone && ` ${spot.zone} 전체를 센 수예요.`}</p>
          </div>
        </>
      )}
    </>
  );
}
