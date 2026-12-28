'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { BODY, overText, SEAT_AT, unitOf, phraseIn, signFor } from '../lib/cover.ts';
import { about, clock, crowdAt, hour, type Crowd } from '../lib/crowd.ts';
import { josa } from '../lib/paper.ts';
import { hideFriend, mean, seconds, then, touches, verdict, type Crowded, type Pair, type Wear } from '../lib/seek.ts';
import { Share } from './Share.tsx';
import css from './Seek.module.css';

type Side = 'busy' | 'calm';
const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

function Figure({ hat, scarf }: Wear) {
  return <>{hat && <b className={css.hat} />}{scarf && <b className={css.scarf} />}</>;
}

/** 가장 붐비는 때와 한산한 때의 사람들 속에서 일행을 직접 찾아보고, 걸린 시간을 견준다. */
export function Seek({ name, slug, text, word, crowd, pair, onClose }: { name: string; slug: string; text: string; word: string; crowd: Crowd; pair: Pair; onClose: () => void }) {
  const unit = useMemo(() => unitOf(crowd, overText(signFor(phraseIn(text, word)))), [crowd, text, word]);
  const [times, setTimes] = useState<Record<Side, number[]>>({ busy: [], calm: [] });
  const [round, setRound] = useState(0);
  /** 찾는 차례. 다시 찾을 때마다 바꿔서, 두 번째라 빨라지는 몫을 나눈다. */
  const order: Side[] = round % 2 ? ['calm', 'busy'] : ['busy', 'calm'];
  const [turn, setTurn] = useState(0);
  const [scene, setScene] = useState<Crowded>();
  const [found, setFound] = useState<number | 'gaveUp'>();
  const [missed, setMissed] = useState(0);
  const began = useRef(0);
  const top = useRef<HTMLElement>(null);

  // 그림과 단추가 한 화면에 들어오게 한다.
  useEffect(() => { top.current?.closest('article')?.scrollIntoView({ block: 'start' }); }, [turn, round]);

  const side = order[Math.min(turn, 1)];
  const at = pair[side];
  const value = crowdAt(crowd, at)!;
  const when = (s: Side) => (pair[s] === null ? '지금' : hour(pair[s]!));
  const done = turn > 1;

  const start = () => {
    setScene(hideFriend(Math.round((value.min || value.max) / unit)));
    setFound(undefined);
    setMissed(0);
    // 사람들이 화면에 그려진 뒤부터 잰다.
    requestAnimationFrame(() => requestAnimationFrame(() => { began.current = performance.now(); }));
  };
  const tap = (e: PointerEvent<HTMLDivElement>) => {
    if (!scene || found !== undefined) return;
    const box = e.currentTarget.getBoundingClientRect();
    const k = 100 / box.width;
    if (!touches(scene.friend, (e.clientX - box.left) * k, (e.clientY - box.top) * k)) return setMissed((n) => n + 1);
    const took = performance.now() - began.current;
    setFound(took);
    setTimes((t) => ({ ...t, [side]: [...t[side], took] }));
  };
  const next = () => { setTurn(turn + 1); setScene(undefined); setFound(undefined); };
  const again = () => { setRound(round + 1); setTurn(0); setScene(undefined); setFound(undefined); };

  const both = times.busy.length > 0 && times.calm.length > 0;
  const busy = both ? mean(times.busy) : 0;
  const calm = both ? mean(times.calm) : 0;
  const tries = Math.min(times.busy.length, times.calm.length);

  return (
    <section ref={top} className={css.seek} aria-label="일행 찾기">
      <div className={css.floor} onPointerDown={tap}>
        {done ? (
          <div className={css.card}>
            {both ? (
              <>
                <h3>{verdict(busy, calm, when('calm'))}</h3>
                <dl className={css.result}>
                  {(['busy', 'calm'] as const).map((s) => (
                    <div key={s}>
                      <dt>{when(s)}<small>{about(crowdAt(crowd, pair[s])!)}</small></dt>
                      <dd><i className={LEVEL_CLASS[crowdAt(crowd, pair[s])!.level]} style={{ width: `${Math.max(3, (mean(times[s]) / Math.max(busy, calm)) * 100)}%` }} /><b>{seconds(mean(times[s]))}</b></dd>
                    </div>
                  ))}
                </dl>
                <p>{tries > 1 ? `${tries}번씩 찾은 평균이에요.` : '한 번씩 잰 값이라 찾을 때마다 달라요.'}</p>
              </>
            ) : <h3>두 시각에서 모두 찾아야 견줄 수 있어요</h3>}
          </div>
        ) : !scene ? (
          <div className={css.card}>
            <span className={css.friend} aria-hidden="true"><Figure hat scarf /></span>
            <h3>{when(side)}, {name}에서 일행을 찾아보세요</h3>
            <p>모자와 목도리를 둘 다 한 사람이에요.<br />{josa(when('busy'), '과', '와')} {when('calm')}, 몇 초씩 걸리는지 견주어요.</p>
            <button type="button" className={css.go} onClick={start}>찾기 시작</button>
          </div>
        ) : (
          <div className={found === undefined ? css.people : `${css.people} ${css.over}`} aria-hidden="true">
            {scene.people.map(({ seat, hat, scarf }) => (
              <i
                key={seat} data-friend={seat === scene.friend || undefined}
                style={{ width: `${BODY.w}cqw`, height: `${BODY.h}cqw`, left: `${(SEAT_AT[seat].x - BODY.w / 2).toFixed(2)}cqw`, top: `${(SEAT_AT[seat].y - BODY.h).toFixed(2)}cqw`, zIndex: Math.round(SEAT_AT[seat].y) }}
              ><Figure hat={hat} scarf={scarf} /></i>
            ))}
          </div>
        )}
      </div>
      {!done && (
        <dl className="reading">
          <div><dt>{at === null ? '지금' : '예측'}</dt><dd>{at === null ? clock(crowd.at) : when(side)}</dd></div>
          <div><dt>사람 수</dt><dd>{about(value)}</dd></div>
          <div className={LEVEL_CLASS[value.level]}><dt>붐비는 정도</dt><dd>{value.level}</dd></div>
        </dl>
      )}
      <p className={css.say} aria-live="polite">
        {done ? '' : found === 'gaveUp' ? '여기 있었어요.' : found !== undefined ? `${seconds(found)} 만에 찾았어요.` : missed ? '다른 사람이에요. 모자와 목도리를 둘 다 한 사람이에요.' : scene ? '찾으면 그 사람을 누르세요.' : `그림의 사람 하나는 ${unit.toLocaleString('ko-KR')}명이에요.`}
      </p>
      <div className="actions">
        {done ? (
          <>
            {both && calm * 1.1 <= busy
              ? <Share path={`/place/${encodeURIComponent(slug)}${pair.calm === null ? '' : `?at=${pair.calm}`}`} text={`${name}에서 만날 거면 ${when('calm')}${pair.calm === null ? '이' : ''} 어때? 사람들 속에서 일행 찾기를 해 보니 ${then(when('busy'))} ${seconds(busy)}, ${then(when('calm'))} ${seconds(calm)} 걸렸어.`}>{pair.calm === null ? '지금 만나자고 보내기' : `${when('calm')}에 만나자고 보내기`}</Share>
              : <button type="button" onClick={again}>차례를 바꿔 다시 찾기</button>}
            {both && calm * 1.1 <= busy && <button type="button" onClick={again}>다시 찾기</button>}
          </>
        ) : found !== undefined
          ? <button type="button" onClick={next}>{turn === 0 ? `이번에는 ${when(order[1])}` : '견주어 보기'}</button>
          : scene && <button type="button" onClick={() => setFound('gaveUp')}>못 찾겠어요</button>}
        <button type="button" className={css.quit} onClick={onClose}>그만하기</button>
      </div>
    </section>
  );
}
