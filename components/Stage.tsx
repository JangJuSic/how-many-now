'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Air } from '../lib/air.ts';
import { doorsAt, sayHours } from '../lib/doors.ts';
import { about, clock, crowdAt, hour, type Crowd } from '../lib/crowd.ts';
import { calmAt, calmerNear, claimIn, figures, type Near, nextCalm, SLOTS_AT, standing, stepsOf, unitFor } from '../lib/stage.ts';
import { useMeetings } from './promises.ts';
import { Picture } from './Picture.tsx';
import { Said } from './Said.tsx';
import { Share } from './Share.tsx';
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
  asked: string;
  week: string;
  questionUrl: string;
  entityUrl?: string;
  crowd: Crowd;
  /** 걸어서나 한두 정거장에 갈 만한 놀 곳, 가까운 순서 */
  near: Near[];
};

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

const when = (at: number | null) => (at === null ? '지금' : hour(at));

/** AI의 문장 위로 그 시각의 사람이 걸어 들어온다. 옆으로 밀면 시각이 바뀐다. */
export function Stage({ scene, crowds, onNext }: { scene: Scene; crowds: Record<string, Crowd>; onNext: () => void }) {
  const { crowd } = scene;
  const steps = useMemo(() => stepsOf(crowd), [crowd]);
  const [step, setStep] = useState(0);
  const [entered, setEntered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [shown, setShown] = useState(false);
  const meetings = useMeetings();
  const [air, setAir] = useState<Air>();
  const drag = useRef<{ x: number; step: number } | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let gone = false;
    fetch(`/air/${encodeURIComponent(scene.slug)}`).then((r) => r.json()).then((a: Air) => { if (!gone) setAir(a); }).catch(() => {
      // 못 받으면 먼지 줄만 비운다. 사람 수는 그대로 보인다.
    });
    return () => { gone = true; };
  }, [scene.slug]);

  // 문장을 먼저 읽을 틈을 주고 사람을 들여보낸다.
  useEffect(() => {
    const timer = setTimeout(() => setEntered(true), 900);
    return () => clearTimeout(timer);
  }, []);

  // 손대지 않으면 가장 붐빌 때까지 시간이 한 번 흐르고 지금으로 돌아온다. AI의 말이 언제 묻히는지 먼저 보여준다.
  const worst = useMemo(() => {
    const max = steps.map((s) => crowdAt(crowd, s)!.max);
    return max.indexOf(Math.max(...max));
  }, [crowd, steps]);
  useEffect(() => {
    if (touched || shown || !entered || worst === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => {
      if (step < worst) return setStep(step + 1);
      setShown(true);
      setStep(0);
    }, step === 0 ? 2200 : step === worst ? 3200 : 420);
    return () => clearTimeout(timer);
  }, [touched, shown, entered, step, worst]);

  const at = steps[step];
  const value = crowdAt(crowd, at)!;
  const unit = unitFor(crowd);
  const count = figures(value, unit);
  const here = useMemo(() => standing(value.level, entered ? count : 0), [value.level, count, entered]);
  const calm = calmAt(crowd, at, scene.name);
  const doors = doorsAt(scene.name, at ?? crowd.at);
  const calmStep = nextCalm(crowd, step, scene.name);
  const instead = calm ? undefined : calmerNear(scene.near, crowds, at, value);
  const top = Math.max(...steps.map((s) => crowdAt(crowd, s)!.max), 1);

  const query = at === null ? '' : `?at=${at}`;

  const go = (next: number) => {
    const n = Math.max(0, Math.min(steps.length - 1, next));
    if (n === step) return;
    if (calmAt(crowd, steps[n], scene.name) && !calm) navigator.vibrate?.(12);
    setTouched(true);
    setStep(n);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current || !box.current) return;
    go(drag.current.step + Math.round(((e.clientX - drag.current.x) / box.current.clientWidth) * steps.length));
  };

  return (
    <article className="stage">
      <header>
        <h2>{scene.name}{scene.name !== scene.area && <small> {scene.area} 일대의 사람 수</small>}</h2>
        <p className="answer">
          “<Said scene={scene} />” <span>AI 문장 출처: <a href={scene.questionUrl}>GenRank.com 원문</a> <span className="wk">({scene.week})</span></span>
        </p>
      </header>
      <div
        ref={box} className={`floor${calm ? ' calm' : ''}`}
        onPointerDown={(e) => { setTouched(true); drag.current = { x: e.clientX, step }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={move} onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}
      >
        <p className="claim" aria-hidden="true">{claimIn(scene.text, scene.word)}</p>
        <div className="people" aria-hidden="true">
          {SLOTS_AT.map((s, i) => (
            <i
              key={i} className={here.has(i) ? 'in' : undefined}
              style={{ left: `${s.x}%`, top: `${s.y}%`, transitionDelay: `${(i * 37) % 320}ms`, ['--from' as string]: s.x < 50 ? '-90px' : '90px' }}
            />
          ))}
        </div>
        {!touched && steps.length > 1 && <span className="hint" aria-hidden="true">{step > 0 && !shown ? '시간을 미리 돌려 보는 중' : '← 밀면 시간이 바뀌어요 →'}</span>}
      </div>

      <dl className="reading" aria-live="polite">
        <div><dt>{at === null ? '지금' : '예측'}</dt><dd>{at === null ? clock(crowd.at) : hour(at)}</dd></div>
        {doors.state === 'closed' && <div className="shut"><dt>{doors.dayOff ? '이날 쉬어요' : sayHours(doors)}</dt><dd>문 닫음</dd></div>}
        <div><dt>사람 수</dt><dd>{about(value)}</dd></div>
        <div className={LEVEL_CLASS[value.level]}><dt>붐비는 정도</dt><dd>{value.level}</dd></div>
      </dl>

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
          <button type="button" onClick={() => go(calmStep)}>{calmStep === 0 ? '여유로운 지금으로 돌아가기' : `여유로운 ${hour(steps[calmStep]!)}로 옮기기`}</button>
        ) : (
          <button type="button" onClick={onNext}>오늘은 여유로운 때가 없어요. 다른 곳 보기</button>
        )}
        {at !== null && calm && (
          <a
            href={`/alarm/${encodeURIComponent(scene.slug)}?at=${at}`} download="plan.ics"
            onClick={() => { if (!meetings.has(scene.slug, at)) meetings.toggle({ slug: scene.slug, name: scene.name, at, seen: value.min || value.max, level: value.level }); }}
          >
            {meetings.has(scene.slug, at) ? '알림 받았어요' : '1시간 전 알림'}
          </a>
        )}
      </div>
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
            <Link href={`/place/${encodeURIComponent(scene.slug)}`} prefetch={false}>날씨와 먼지</Link>
            {air?.fine && <small>{air.dust && `미세먼지 ${air.dust.label} ${air.dust.value}, `}초미세먼지 {air.fine.label} {air.fine.value}{air.temp !== undefined && `, ${air.temp}도`} ({air.at})</small>}
          </li>
        </ul>
        <p>
          그림의 사람 하나는 {unit.toLocaleString('ko-KR')}명이에요. {scene.name !== scene.area && `${scene.name}만 따로 잰 값이 없어 ${scene.area} 일대의 사람 수예요. `}
          붐비는 정도는 서울시가 정한 단계예요. 이 문장은 “{scene.asked}”라는 질문에 {scene.ai}가 한 답에서 가져왔어요.
        </p>
      </details>
    </article>
  );
}
