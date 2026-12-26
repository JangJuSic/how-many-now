import { useState } from 'react';
import { agesAt, isShut, peakOf, sayAt, valueAt, type At } from '../../lib/board.ts';
import { clip } from '../../lib/paper.ts';
import type { Spot } from '../../lib/spots.ts';
import type { App } from './app.ts';
import { AirStrip, count, Origin } from './parts.tsx';
import css from './screens.module.css';

/** 한 줄에 서는 사람 그림의 가장 많은 수 */
const ROOM = 8;
const UNITS = [1, 2, 5].flatMap((n) => [1, 10, 100, 1000, 10_000].map((z) => n * z)).sort((a, b) => a - b);
/** 나이는 재서 셀 수 없는 어림이라 끝자리를 둥글린다. */
const rough = (n: number) => { const z = n >= 1000 ? 100 : n >= 100 ? 10 : 1; return Math.round(n / z) * z; };

/** 나이대의 사람 그림. 아이는 작고, 70대 이상은 지팡이를 짚는다. */
const Person = ({ age }: { age: number }) => (
  <svg viewBox="0 0 34 40" aria-hidden="true">
    <g transform={`translate(${[4.8, 2, 0][age] ?? 0} ${[12.8, 5.2, 0][age] ?? 0}) scale(${[0.68, 0.87, 1][age] ?? 1})`}>
      <circle cx="15" cy="9" r="7.5" /><path d="M2 40V31c0-8 5-12 13-12s13 4 13 12v9z" />
    </g>
    {age === 7 && <path className={css.cane} d="M32 40V26c0-3-4-3-4 0" />}
  </svg>
);

/** 그 시각에 있을 사람들을 나이대별로 본다. */
export function CrowdScreen({ app }: { app: App }) {
  const { board, spot } = app;
  // 고른 시각은 장소를 바꿔도 남는다. 고르기 전에는 지금을, 밤이나 문 닫은 때면 가장 많을 때를 본다.
  const [picked, setPicked] = useState<At>();
  const timeAt = (s: Spot): At => (picked !== undefined && valueAt(board, s, picked) ? picked : !app.base && valueAt(board, s, 0) && !isShut(board, s, 0) ? 0 : peakOf(board, s));
  const at = timeAt(spot);
  const peak = peakOf(board, spot);
  const value = valueAt(board, spot, at);
  const most = valueAt(board, spot, peak);
  const ages = agesAt(board, spot, at);
  const top = Math.max(...(ages?.map((a) => a.count) ?? [0]));
  const leader = ages?.find((a) => a.count === top)?.label;
  const each = UNITS.find((u) => top / u <= ROOM) ?? UNITS.at(-1)!;

  const told = board.told[spot.name];
  // 큰 글자에는 말이 끊기는 곳까지만 쓴다.
  const quote = told && `${told.claim}${clip(told.text, told.claim, 14).tail.replace(/^(?=[^\s,.…])/, ' ').split(/[,.(…]/)[0].trimEnd()}`;
  const when = sayAt(board, at);
  return (
    <div className={css.in}>
      <p className={css.who}>{told ? <>{told.ai}의 말 <Origin url={told.url}>GenRank 원문</Origin></> : spot.kind}</p>
      <h1 className={css.loud}>{quote ? `“${quote}”` : spot.name}</h1>
      <div className={css.two}>
        <button type="button" className={css.ask} aria-haspopup="dialog" onClick={() => app.askPlace({ title: '어디를 볼까요?', current: spot.name, at: timeAt, done: app.look })}>{spot.name}</button>
        {value && <button type="button" className={css.ask} aria-haspopup="dialog" onClick={() => app.askTime(spot.name, at, setPicked)}>{at ? `${when}에` : '지금'} 가면</button>}
      </div>
      {!board.state && <AirStrip app={app} spot={spot} at={at} />}
      {!value && <p className={css.lead}>{board.state === 'waiting' ? '사람 수를 받고 있어요.' : board.state ? '서울시 사람 수가 잠깐 안 와요. 조금 뒤에 다시 열어 주세요.' : '이곳의 사람 수를 못 불러왔어요. 다른 곳을 골라 보세요.'}</p>}
      {value && (
        <>
          <h2 className={css.total}>{when} 최대 {count(value.max)}{ages && <span><b>{leader}</b>{leader!.endsWith('대') ? '가' : '이'} 가장 많아요</span>}</h2>
          {ages ? (
            <>
              <p className={css.fine}>그림 하나가 약 {count(each)}이에요.{at > 0 && ' 서울시 예측에는 나이가 없어서, 예측한 사람 수를 지금의 나이 비율로 나눈 어림이에요.'}</p>
              <ul className={css.ages}>
                {ages.map((a, i) => (
                  <li key={a.label} data-most={a.count === top || undefined}>
                    <p><b>{a.label}</b>약 {count(rough(a.count))}</p>
                    <span data-few={a.count < each / 2 || undefined}>{Array.from({ length: Math.max(1, Math.round(a.count / each)) }, (_, k) => <Person key={k} age={i} />)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className={css.fine}>나이대 자료는 지금 안 와요.</p>}
          <p className={css.lead}>{isShut(board, spot, at) ? '이때는 문을 닫아요. ' : `서울시 단계로는 ‘${value.level}’. `}{peak === at ? '볼 수 있는 때 가운데 가장 많아요.' : `가장 많은 때는 ${sayAt(board, peak)}, ${count(most!.max)}이에요.`}</p>
          <p className={css.src}>사람 수는 서울시가 추정한 값 가운데 많게 잡은 값이에요.{spot.zone && ` ${spot.zone} 전체를 센 수예요.`}</p>
        </>
      )}
    </div>
  );
}
