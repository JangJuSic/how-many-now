'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Air } from '../lib/air.ts';
import { doorsAt, sayHours } from '../lib/doors.ts';
import { about, clock, crowdAt, hour, type Crowd } from '../lib/crowd.ts';
import { overText, phraseIn, signFor, unitOf } from '../lib/cover.ts';
import { calmAt, calmerNear, claimIn, type Near, nextCalm, stepsOf } from '../lib/stage.ts';
import { LEVEL, paceOf } from '../lib/tilt.ts';
import { useMeetings } from './promises.ts';
import { Picture } from './Picture.tsx';
import { Said } from './Said.tsx';
import { Scene as Says } from './Scene.tsx';
import { Share } from './Share.tsx';
import { useTilt } from './tilt.ts';
import { mapUrl } from './Why.tsx';

export type Scene = {
  id: string;
  slug: string;
  /** 장소 이름, 구역 안의 한 곳이면 그 이름 */
  name: string;
  /** 사람 수를 잰 구역의 이름 */
  area: string;
  text: string;
  word: string;
  ai: string;
  /** GenRank 질문 주소의 이름 */
  ask: string;
  asked: string;
  /** 질문의 짧은 이름 */
  source: string;
  week: string;
  questionUrl: string;
  entityUrl?: string;
  crowd: Crowd;
  /** 걸어서나 한두 정거장에 갈 만한 놀 곳, 가까운 순서 */
  near: Near[];
};

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

const when = (at: number | null) => (at === null ? '지금' : hour(at));
const to = (at: number | null) => (at === null ? '지금으로' : `${hour(at)}로`);

/** AI의 말을 그 시각의 사람들이 덮는다. 누르면 한 시간씩 지나가고, 휴대폰을 기울여도 시간이 간다. 여유로운 때에 말이 읽힌다. */
export function Stage({ scene, crowds, air: given, onNext }: { scene: Scene; crowds: Record<string, Crowd>; /** 서버가 먼저 받아 둔 먼지와 날씨 */ air?: Air; onNext: () => void }) {
  const { crowd } = scene;
  const steps = useMemo(() => stepsOf(crowd), [crowd]);
  const [step, setStep] = useState(0);
  const [entered, setEntered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [shown, setShown] = useState(false);
  /** 사람들이 쏟아진 쪽. 오른쪽이 1, 왼쪽이 -1 */
  const [lean, setLean] = useState(0);
  const meetings = useMeetings();
  const [air, setAir] = useState(given);

  useEffect(() => {
    if (given?.at) return;
    let gone = false;
    fetch(`/air/${encodeURIComponent(scene.slug)}`).then((r) => r.json()).then((a: Air) => { if (!gone) setAir(a); }).catch(() => {
      // 못 받으면 먼지 줄만 비운다. 사람 수는 그대로 보인다.
    });
    return () => { gone = true; };
  }, [scene.slug, given]);

  // 화면을 연 직후의 흔들림으로 시간이 넘어가지 않게 잠깐 기다린다.
  useEffect(() => {
    const timer = setTimeout(() => setEntered(true), 900);
    return () => clearTimeout(timer);
  }, []);

  // 지금 이미 여유로우면 가장 붐빌 때까지 한 번 흘러갔다 돌아와서, 말이 언제 묻히는지 먼저 보여준다.
  const worst = useMemo(() => {
    if (!calmAt(crowd, null, scene.name)) return 0;
    const max = steps.map((s) => crowdAt(crowd, s)!.max);
    return max.indexOf(Math.max(...max));
  }, [crowd, steps, scene.name]);
  useEffect(() => {
    if (touched || shown || !entered || worst === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => {
      if (step < worst) return setStep(step + 1);
      setShown(true);
      setStep(0);
    }, step === 0 ? 2200 : step === worst ? 3200 : 420);
    return () => clearTimeout(timer);
  }, [touched, shown, entered, step, worst]);

  // 단추를 누르면 그 시각까지 한 시간씩 지나간다.
  const [goal, setGoal] = useState<number>();
  useEffect(() => {
    if (goal === undefined) return;
    if (goal === step) return setGoal(undefined);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setStep(still ? goal : step + Math.sign(goal - step)), still ? 0 : 230);
    return () => clearTimeout(timer);
  }, [goal, step]);

  const at = steps[step];
  const value = crowdAt(crowd, at)!;
  const phrase = useMemo(() => phraseIn(scene.text, scene.word), [scene.text, scene.word]);
  const unit = useMemo(() => unitOf(crowd, overText(signFor(phrase))), [crowd, phrase]);
  const calm = calmAt(crowd, at, scene.name);
  const doors = doorsAt(scene.name, at ?? crowd.at);
  const calmStep = nextCalm(crowd, step, scene.name);
  // 여유로운 때가 오기 전에도, 그 시각을 바로 알림으로 받아 둘 수 있다.
  const remind = calm ? at : calmStep > 0 ? steps[calmStep] : null;
  const then = crowdAt(crowd, remind)!;
  const instead = calm ? undefined : calmerNear(scene.near, crowds, at, value);
  const top = Math.max(...steps.map((s) => crowdAt(crowd, s)!.max), 1);

  const query = at === null ? '' : `?at=${at}`;

  const go = (next: number) => {
    const n = Math.max(0, Math.min(steps.length - 1, next));
    if (n === step) return;
    if (calmAt(crowd, steps[n], scene.name) && !calm) navigator.vibrate?.(12);
    setTouched(true);
    setGoal(undefined);
    setLean(Math.sign(n - step));
    setStep(n);
  };

  const floor = useRef<HTMLDivElement>(null);
  // 바로 든 적이 있어야 기울인 것으로 친다. 옆으로 누워서 볼 때 시간이 저절로 가지 않게 한다.
  const ready = useRef(false);
  const moved = useRef(0);
  const [tilted, setTilted] = useState(false);
  const tilt = useTilt(floor, (roll) => {
    if (Math.abs(roll) < LEVEL) { ready.current = true; return; }
    if (!ready.current || !entered) return;
    const way = Math.sign(roll);
    const n = step + way;
    if (n < 0 || n >= steps.length) return;
    setLean(way);
    const pace = paceOf(roll);
    if (pace === undefined || performance.now() - moved.current < pace) return;
    moved.current = performance.now();
    setTilted(true);
    go(n);
    // 여유로운 때에 닿으면 멈춘다. 휴대폰을 바로 세웠다가 다시 기울이면 더 간다.
    if (!calm && calmAt(crowd, steps[n], scene.name)) ready.current = false;
  });
  // 그림 어디를 눌러도 다음 시각으로 간다. 마지막 시각에서는 지금으로 돌아온다.
  const next = (step + 1) % steps.length;
  const previewing = !touched && !shown && step > 0;

  return (
    <article className="stage">
      <header>
        <h2>{scene.name}{doors.state === 'closed' && <small> {at === null ? '지금' : hour(at)} 문 닫음 ({doors.dayOff ? '이날 쉬어요' : sayHours(doors)})</small>}</h2>
        <p className="told">AI의 말 “{phrase.words.join(' ')}{phrase.cut && '…'}”</p>
        <p>출처: <a className="src" href={scene.questionUrl}>GenRank.com “{scene.source}” 질문</a> <span className="wk">({scene.week})</span></p>
      </header>
      <div className="floor" ref={floor}>
        <Says text={scene.text} word={scene.word} crowd={crowd} at={at} lean={lean} />
        {steps.length > 1 && (
          <>
            <button type="button" className="next" onClick={() => go(next)}>
              <span>{previewing ? '시간을 미리 돌려 보는 중' : `${to(steps[next])}${next ? ' ›' : ''}`}</span>
            </button>
            {step > 0 && !previewing && <button type="button" className="prev" onClick={() => go(step - 1)}><span>‹ {to(steps[step - 1])}</span></button>}
            {tilt.state === 'ask' && <button type="button" className="tilt" onClick={tilt.ask}><span>기울여서 시간 넘기기</span></button>}
            {tilt.state === 'on' && !tilted && <p className="tilt"><span>휴대폰을 옆으로 기울여 보세요</span></p>}
          </>
        )}
      </div>

      <dl className="reading" aria-live="polite">
        <div><dt>{at === null ? '지금' : '예측'}</dt><dd>{at === null ? clock(crowd.at) : hour(at)}</dd></div>
        <div><dt>{scene.name === scene.area ? '사람 수' : `${scene.area} 일대`}</dt><dd>{about(value)}</dd></div>
        <div className={LEVEL_CLASS[value.level]}><dt>붐비는 정도</dt><dd>{value.level}</dd></div>
      </dl>
      {air?.at && (
        <p className="sky">
          {air.temp !== undefined && <span>지금 날씨 <b>{air.temp}도</b>{air.rain && <>, <b>{air.rain === '없음' ? '비나 눈 안 옴' : air.rain}</b></>}</span>}
          {(air.dust || air.fine) && <span>{air.dust && <>미세먼지 <b>{air.dust.label}</b> {air.dust.value}</>}{air.dust && air.fine && ', '}{air.fine && <>초미세먼지 <b>{air.fine.label}</b> {air.fine.value}</>} ({air.at})</span>}
        </p>
      )}

      {steps.length > 1 && (
        <div className="bars mini" role="group" aria-label="시각 고르기">
          {steps.map((s, i) => {
            const v = crowdAt(crowd, s)!;
            return (
              <button key={i} type="button" aria-pressed={i === step} onClick={() => go(i)} aria-label={`${when(s)} ${about(v)}, ${v.level}`}>
                <span className={LEVEL_CLASS[v.level]} style={{ height: `${Math.max(6, (v.max / top) * 100)}%` }} />
                <small>{i === 0 ? '지금' : i % 3 === 0 ? hour(s!).replace(/^(오전|오후) /, '') : ''}</small>
              </button>
            );
          })}
        </div>
      )}

      <div className="actions">
        {calm ? (
          <Share
            path={`/place/${encodeURIComponent(scene.slug)}${query}`}
            text={at === null
              ? `${scene.name}, 지금 ${about(value)}. 여유롭대. (${clock(crowd.at)}에 잰 서울시 추정값)`
              : `${hour(at)}에 ${scene.name}에서 볼까? 그때 ${about(value)}, 여유로울 거래. (서울시 예측)`}
          >
            {at === null ? '지금 여유롭다고 보내기' : `${hour(at)}로 보내기`}
          </Share>
        ) : calmStep >= 0 ? (
          <button type="button" onClick={() => { setTouched(true); setLean(Math.sign(calmStep - step)); setGoal(calmStep); }}>{calmStep === 0 ? '여유로운 지금 보기' : `여유로운 ${hour(steps[calmStep]!)} 보기`}</button>
        ) : (
          <button type="button" onClick={onNext}>오늘은 여유로운 때가 없어요. 다른 곳 보기</button>
        )}
        {remind !== null && (
          <a
            aria-label={`${hour(remind)} 1시간 전 알림 받기`} href={`/alarm/${encodeURIComponent(scene.slug)}?at=${remind}`} download="plan.ics"
            onClick={() => { if (!meetings.has(scene.slug, remind)) meetings.toggle({ slug: scene.slug, name: scene.name, at: remind, seen: then.min || then.max, level: then.level }); }}
          >
            {meetings.has(scene.slug, remind) ? '알림 받았어요' : remind === at ? '1시간 전 알림' : `${hour(remind)} 알림`}
          </a>
        )}
      </div>
      <p className="answer"><span>“<a className="src" href={scene.questionUrl}>{scene.asked}</a>”라고 물었을 때 {scene.ai}의 답</span><br />“<Said scene={scene} />”{scene.entityUrl && <><br /><span><a className="src" href={scene.entityUrl}>GenRank.com에서 {scene.name} 더 보기</a></span></>}</p>
      <details className="extra">
        <summary>더 보기</summary>
        <ul>
          {instead && (
            <li>
              <span>
                {at === null ? '지금' : `${hour(at)}에`} 사람이 더 적은 가까운 곳: <Link href={`/place/${encodeURIComponent(instead.slug)}`} prefetch={false}>{instead.name}</Link>
                <small>{about(instead.value)}, {instead.value.level}. 직선으로 {instead.km < 1 ? `${Math.round(instead.km * 10) * 100}m` : `${Number(instead.km.toFixed(1))}km`}</small>
              </span>
              <Share
                path={`/place/${encodeURIComponent(instead.slug)}${query}`}
                text={`${at === null ? '지금' : `${hour(at)}에`} ${scene.name} 말고 ${instead.name} 어때? 거기가 사람이 더 적대, ${about(instead.value)}. (${at === null ? '서울시 추정값' : '서울시 예측'})`}
              >
                보내기
              </Share>
            </li>
          )}
          <li><Picture src={`/card/${encodeURIComponent(scene.slug)}?word=${encodeURIComponent(claimIn(scene.text, scene.word))}${at === null ? '' : `&at=${at}`}`} /></li>
          <li><a href={mapUrl(scene.name)} target="_blank" rel="noreferrer">가는 길</a></li>
          <li>
            <Link href={`/place/${encodeURIComponent(scene.slug)}`} prefetch={false}>날씨와 먼지 자세히</Link>
          </li>
        </ul>
        <p>
          그림의 사람 하나는 {unit.toLocaleString('ko-KR')}명이에요. 붐비는 단계가 높을수록 글자를 더 많이 가려요. {scene.name !== scene.area && `${scene.name}만 따로 잰 값이 없어 ${scene.area} 일대의 사람 수예요. `}
          붐비는 정도는 서울시가 정한 단계예요.
        </p>
      </details>
    </article>
  );
}
