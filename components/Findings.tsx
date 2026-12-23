'use client';

import Link from 'next/link';
import { about, hour } from '../lib/crowd.ts';
import { busyByHour, missedByAi } from '../lib/findings.ts';
import type { Dot, Theme } from './Explorer.tsx';

type Props = {
  dots: Dot[];
  themes: Theme[];
  theme?: Theme;
  /** AI 답에 이름이 나오지 않은 곳 */
  unnamed: string[];
  steps: (number | null)[];
  step: number;
  onStep: (step: number) => void;
};

/** AI 추천과 서울시 사람 수를 맞춰 봐야 알 수 있는 사실. 모두 화면을 열 때의 값으로 센다. */
export function Findings({ dots, themes, theme, unnamed, steps, step, onStep }: Props) {
  const used = theme ? [theme] : themes;
  const slugs = new Set(used.flatMap((t) => t.picks.map((p) => p.slug)));
  const picked = dots.filter((d) => slugs.has(d.slug));
  if (picked.length < 3 || steps.length < 2) return null;

  const hours = busyByHour(picked, steps);
  const [now] = hours;
  const peak = hours.reduce((a, b) => (b.busy > a.busy ? b : a));
  const low = hours.reduce((a, b) => (b.busy < a.busy ? b : a));
  const others = dots.filter((d) => !slugs.has(d.slug));
  const same = theme ? undefined : busyByHour(others, [peak.at])[0];
  const missed = theme ? undefined : missedByAi(dots, new Set(unnamed), steps[step]);
  const when = (at: number | null) => (at === null ? '지금' : hour(at));

  return (
    <section className="wrap list">
      <h2>AI 답에는 없는 사실</h2>
      <p className="fact">
        {peak.busy === 0 ? (
          <>AI가 추천한 {now.total}곳은 앞으로 {steps.length - 1}시간 동안 <b>모두 붐비지 않아요.</b></>
        ) : peak === now ? (
          <>AI가 추천한 {now.total}곳 중 <b>{now.busy}곳이 지금 붐벼요.</b>{low.busy < now.busy && <> {when(low.at)}엔 {low.busy}곳으로 줄어요.</>}</>
        ) : (
          <>AI가 추천한 {now.total}곳 중 {now.busy ? `지금 붐비는 곳은 ${now.busy}곳이에요.` : '지금 붐비는 곳은 없어요.'} <b>{when(peak.at)}엔 {peak.busy}곳이 붐벼요.</b></>
        )}
      </p>
      <div className="bars short" role="group" aria-label="시각마다 붐비는 AI 추천 장소의 수">
        {hours.map((h, i) => (
          <button
            key={i} type="button" aria-pressed={i === step} onClick={() => onStep(i)}
            aria-label={`${when(h.at)} ${h.total}곳 중 ${h.busy}곳이 붐벼요`}
          >
            <span className={h.busy ? 'l2' : 'l0'} style={{ height: `${Math.max(3, (h.busy / Math.max(now.total, 1)) * 100)}%` }}>
              <em>{h.busy}</em>
            </span>
            <small>{i === 0 ? '지금' : i % 3 === 0 ? hour(h.at!).replace(/^(오전|오후) /, '') : ''}</small>
          </button>
        ))}
      </div>
      <p className="more">붐비는 곳의 수예요. 막대를 누르면 지도와 목록이 그 시각으로 바뀌어요.</p>
      {same && same.total > 0 && peak.busy > 0 && (
        <p className="fact">
          {when(peak.at)}에 AI 추천 장소는 <b>{Math.round((peak.busy / peak.total) * 100)}%</b>가 붐비고, AI가 추천하지 않은 {same.total}곳은 <b>{Math.round((same.busy / same.total) * 100)}%</b>가 붐벼요.
        </p>
      )}
      {missed && (
        <p className="fact">
          {when(steps[step])} 서울 놀 곳 중 {missed.rank === 1 ? '사람이 가장 많은' : `${missed.rank}번째로 사람이 많은`}{' '}
          <Link href={`/place/${encodeURIComponent(missed.dot.slug)}`} prefetch={false}><b>{missed.dot.name}</b></Link>
          ({about(missed.value)}). AI들의 답에는 한 번도 나오지 않았어요.
        </p>
      )}
      <p className="more">
        AI 추천은 GenRank.com의{' '}
        {used.map((t, i) => <span key={t.key}>{i > 0 && ', '}<a href={t.url}>{t.title}</a></span>)}
        {' '}질문에서 왔어요. 사람 수와 예측은 서울시 자료이고, &lsquo;약간 붐빔&rsquo;부터 붐비는 곳으로 셌어요.
      </p>
    </section>
  );
}
