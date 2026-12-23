'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { about, clock, crowdAt, hour, type Crowd } from '../lib/crowd.ts';
import { calmAt, figures, nextCalm, SLOTS_AT, standing, stepsOf, unitFor } from '../lib/stage.ts';
import { useMeetings } from './promises.ts';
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
};

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;

export function Said({ scene }: { scene: Pick<Scene, 'text' | 'word'> }) {
  const i = scene.text.indexOf(scene.word);
  return <>{scene.text.slice(0, i)}<mark>{scene.word}</mark>{scene.text.slice(i + scene.word.length)}</>;
}

const when = (at: number | null) => (at === null ? '지금' : hour(at));

/** AI의 문장 위로 그 시각의 사람이 걸어 들어온다. 옆으로 밀면 시각이 바뀐다. */
export function Stage({ scene, onNext }: { scene: Scene; onNext: () => void }) {
  const { crowd } = scene;
  const steps = useMemo(() => stepsOf(crowd), [crowd]);
  const [step, setStep] = useState(0);
  const [entered, setEntered] = useState(false);
  const [touched, setTouched] = useState(false);
  const meetings = useMeetings();
  const drag = useRef<{ x: number; step: number } | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);

  // 문장을 먼저 읽을 틈을 주고 사람을 들여보낸다.
  useEffect(() => {
    const timer = setTimeout(() => setEntered(true), 900);
    return () => clearTimeout(timer);
  }, []);

  // 손대지 않으면 가장 붐빌 때까지 시간이 저절로 흐른다. AI의 말이 언제 가려지는지 먼저 보여준다.
  const worst = useMemo(() => {
    const max = steps.map((s) => crowdAt(crowd, s)!.max);
    return max.indexOf(Math.max(...max));
  }, [crowd, steps]);
  useEffect(() => {
    if (touched || !entered || step >= worst || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setStep(step + 1), step === 0 ? 2200 : 420);
    return () => clearTimeout(timer);
  }, [touched, entered, step, worst]);

  const at = steps[step];
  const value = crowdAt(crowd, at)!;
  const unit = unitFor(crowd);
  const count = figures(value, unit);
  const here = useMemo(() => standing(value.level, entered ? count : 0), [value.level, count, entered]);
  const calm = value.level === '여유';
  const calmStep = nextCalm(crowd, step);
  const top = Math.max(...steps.map((s) => crowdAt(crowd, s)!.max), 1);
  const place = scene.name === scene.area ? scene.name : `${scene.name}(${scene.area} 일대)`;

  const go = (next: number) => {
    const n = Math.max(0, Math.min(steps.length - 1, next));
    if (n === step) return;
    if (calmAt(crowd, steps[n]) && !calm) navigator.vibrate?.(12);
    setTouched(true);
    setStep(n);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current || !box.current) return;
    go(drag.current.step + Math.round(((e.clientX - drag.current.x) / box.current.clientWidth) * steps.length));
  };

  return (
    <article className="stage">
      <p className="asker">“{scene.asked}” <b>{scene.ai}의 답</b></p>
      <div
        ref={box} className={`floor${calm ? ' calm' : ''}`}
        onPointerDown={(e) => { setTouched(true); drag.current = { x: e.clientX, step }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={move} onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}
      >
        <blockquote className={scene.text.length > 70 ? 'long' : undefined}><Said scene={scene} /></blockquote>
        <div className="people" aria-hidden="true">
          {SLOTS_AT.map((s, i) => (
            <i
              key={i} className={here.has(i) ? 'in' : undefined}
              style={{ left: `${s.x}%`, top: `${s.y}%`, transitionDelay: `${(i * 37) % 320}ms`, ['--from' as string]: s.x < 50 ? '-90px' : '90px' }}
            />
          ))}
        </div>
        {!touched && steps.length > 1 && <span className="hint" aria-hidden="true">옆으로 밀어 여유로운 때를 찾아 보세요</span>}
      </div>
      <p className="unit">사람 그림 하나가 {unit.toLocaleString('ko-KR')}명</p>

      <div aria-live="polite">
        <p className="verdict">{when(at)} {place}{at === null ? '에' : '엔'} <span>{about(value)}</span></p>
        <p className="basis">
          {calm ? <b>이때는 AI 말대로 여유로워요.</b> : <b>이때는 AI 말과 달라요.</b>}{' '}
          {at === null ? `${clock(crowd.at)}에 잰 값` : '서울시 예측'}, 서울시 단계 ‘{value.level}’
        </p>
      </div>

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
            path={`/place/${encodeURIComponent(scene.slug)}`}
            text={at === null
              ? `${scene.name}, 지금 ${about(value)}. 여유롭대. (${clock(crowd.at)}에 잰 서울시 추정값)`
              : `${hour(at)}에 ${scene.name}에서 볼까? 그때 ${about(value)}, 여유로울 거래. (서울시 예측)`}
          >
            {at === null ? '지금 여유롭다고 보내기' : `${hour(at)}에 만나자고 보내기`}
          </Share>
        ) : calmStep >= 0 ? (
          <button type="button" onClick={() => go(calmStep)}>{calmStep === 0 ? '여유로운 지금으로 돌아가기' : `여유로운 ${hour(steps[calmStep]!)}로 옮기기`}</button>
        ) : (
          <button type="button" onClick={onNext}>오늘은 여유로운 때가 없어요. 다른 곳 보기</button>
        )}
        <a href={mapUrl(scene.name)} target="_blank" rel="noreferrer">가는 길</a>
      </div>
      <div className="side">
        {at !== null && (
          <button
            type="button" aria-pressed={meetings.has(scene.slug, at)}
            onClick={() => meetings.toggle({ slug: scene.slug, name: scene.name, at, seen: value.min || value.max })}
          >
            {meetings.has(scene.slug, at) ? '약속을 담았어요' : `${hour(at)} 약속 담기`}
          </button>
        )}
        <button type="button" onClick={onNext}>다른 문장 보기</button>
        <Link href={`/place/${encodeURIComponent(scene.slug)}`} prefetch={false}>날씨, 먼지, 나이대</Link>
      </div>
      <p className="source">
        AI 답 원문: <a href={scene.questionUrl}>GenRank.com 질문</a>
        {scene.entityUrl && <>, <a href={scene.entityUrl}>GenRank.com의 {scene.name}</a></>} ({scene.week} 측정)
      </p>
    </article>
  );
}
