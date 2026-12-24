'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { about, clock, crowdAt, hour, levelRank, LEVELS, type Crowd, type Level } from '../lib/crowd.ts';
import { doorsAt } from '../lib/doors.ts';
import { HAN_RIVER, MAP, radius, SEOUL } from '../lib/map.ts';
import { Findings } from './Findings.tsx';
import { useSaved } from './saved.ts';
import { Why, type Reason } from './Why.tsx';

export type Dot = { slug: string; name: string; x: number; y: number; crowd: Crowd };
export type ThemePick = { slug: string; name: string; ais: number };
export type Theme = { key: string; chip: string; title: string; url: string; total: number; picks: ThemePick[] };

const LEVEL_CLASS: Record<Level, string> = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' };
const SHOWN = 5;

type Props = { dots: Dot[]; themes: Theme[]; unnamed: string[]; start?: string; now: number };

export function Explorer({ dots, themes, unnamed, start, now }: Props) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const saved = useSaved();
  const svg = useRef<SVGSVGElement>(null);

  // 여러 곳의 예측 시각을 모은다. 절반 넘는 곳에 값이 있는 시각만 쓴다.
  const steps = useMemo(() => {
    const seen = new Map<number, number>();
    for (const d of dots) for (const f of d.crowd.forecast) seen.set(f.at, (seen.get(f.at) ?? 0) + 1);
    const hours = [...seen].filter(([at, n]) => at > now && n > dots.length / 2).map(([at]) => at);
    return [null, ...hours.sort((a, b) => a - b)];
  }, [dots, now]);
  const at = steps[Math.min(step, steps.length - 1)];

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStep((s) => {
        if (s + 1 >= steps.length) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 900);
    return () => clearInterval(timer);
  }, [playing, steps.length]);

  const theme = themes.find((t) => t.key === start);
  const picks = useMemo(() => new Map(theme?.picks.map((p) => [p.slug, p])), [theme]);
  const shown = dots
    .map((d) => ({ ...d, value: crowdAt(d.crowd, at) }))
    .filter((d): d is Dot & { value: NonNullable<ReturnType<typeof crowdAt>> } => !!d.value);
  const active = theme ? shown.filter((d) => picks.has(d.slug)) : shown;
  // 장소마다 어느 질문에서 몇 개의 AI가 추천했는지
  const reasons = useMemo(() => {
    const map = new Map<string, Reason[]>();
    for (const t of theme ? [theme] : themes) {
      for (const p of t.picks) map.set(p.slug, [...(map.get(p.slug) ?? []), { key: t.key, chip: t.chip, url: t.url, total: t.total, ais: p.ais }]);
    }
    return map;
  }, [theme, themes]);
  const nameOf = (d: Dot) => picks.get(d.slug)?.name ?? d.name;
  // 목록은 AI가 추천한 곳만. 추천을 못 불러왔을 때는 전체를 보여준다.
  const listed = reasons.size ? active.filter((d) => reasons.has(d.slug)) : active;
  const shutNow = (d: Dot) => doorsAt(nameOf(d), at ?? d.crowd.at).state === 'closed';
  const calm = [...listed].sort((a, b) => Number(shutNow(a)) - Number(shutNow(b)) || levelRank(a.value.level) - levelRank(b.value.level) || a.value.max - b.value.max);
  const order = busy ? [...calm].reverse() : calm;
  const top = [...active].sort((a, b) => b.value.max - a.value.max)[0];
  const pick = shown.find((d) => d.slug === picked);
  const mine = shown.filter((d) => saved.has(d.slug));

  // 이름표는 고른 곳과 목록에 나온 곳만, 서로 겹치지 않게 붙인다.
  const labels: { slug: string; text: string; x: number; y: number; end: boolean }[] = [];
  const taken: [number, number, number, number][] = [];
  const candidates = [pick, ...order.slice(0, SHOWN)].filter((d, i, all) => d && all.indexOf(d) === i) as typeof shown;
  for (const d of candidates) {
    const text = nameOf(d);
    const width = [...text].reduce((w, c) => w + (/[\x20-\x7e·]/.test(c) ? 6 : 10.5), 0);
    const gap = radius(d.value.max) + 4;
    for (const end of d.x + gap + width > MAP.width ? [true, false] : [false, true]) {
      const x0 = end ? d.x - gap - width : d.x + gap;
      const box: [number, number, number, number] = [x0, d.y - 7, x0 + width, d.y + 7];
      if (x0 < 0 || box[2] > MAP.width) continue;
      if (taken.some((t) => box[0] < t[2] && t[0] < box[2] && box[1] < t[3] && t[1] < box[3])) continue;
      taken.push(box);
      labels.push({ slug: d.slug, text, x: end ? d.x - gap : d.x + gap, y: d.y + 4, end });
      break;
    }
  }

  const choose = (e: React.MouseEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return;
    const x = ((e.clientX - box.left) / box.width) * MAP.width;
    const y = ((e.clientY - box.top) / box.height) * MAP.height;
    const near = active
      .map((d) => ({ d, far: Math.hypot(d.x - x, d.y - y) - radius(d.value.max) }))
      .sort((a, b) => a.far - b.far)[0];
    setPicked(near && near.far < 18 ? near.d.slug : undefined);
  };

  const when = at === null ? '지금' : hour(at);
  const oldest = Math.min(...dots.map((d) => d.crowd.at));

  const findings = (
    <Findings
      dots={dots} themes={themes} theme={theme} unnamed={unnamed} steps={steps} step={Math.min(step, steps.length - 1)}
      onStep={(i) => { setPlaying(false); setStep(i); }}
    />
  );

  return (
    <div className="explorer">
      <div className="wrap">
        {themes.length > 0 && (
          <nav className="chips" aria-label="어떤 날이에요?">
            <Link href="/map" scroll={false} prefetch={false} aria-current={!theme || undefined}>전체</Link>
            {themes.map((t) => (
              <Link key={t.key} href={`/go/${encodeURIComponent(t.key)}`} scroll={false} prefetch={false} aria-current={t.key === start || undefined}>
                {t.chip}
              </Link>
            ))}
          </nav>
        )}

        {top && (
          <p className="now">
            <i className={LEVEL_CLASS[top.value.level]} />
            {at === null ? '지금 사람이 가장 많은 곳은' : `${when}에 가장 많을 곳은`}<br />{nameOf(top)}, <span>{about(top.value)}</span>
          </p>
        )}

        <svg ref={svg} className="map" viewBox={`0 0 ${MAP.width} ${MAP.height}`} onClick={choose} role="img" aria-label={`${when} 서울 놀 곳의 사람 수 지도. 값은 아래 목록에 있어요.`}>
          <defs>
            <clipPath id="seoul"><polygon points={SEOUL} /></clipPath>
          </defs>
          <polygon className="land" points={SEOUL} />
          <polyline className="river" points={HAN_RIVER} clipPath="url(#seoul)" />
          {[...shown].sort((a, b) => b.value.max - a.value.max).map((d) => (
            <circle
              key={d.slug}
              className={`dot ${LEVEL_CLASS[d.value.level]}${theme && !picks.has(d.slug) ? ' dim' : ''}${d.slug === picked ? ' on' : ''}`}
              cx={d.x}
              cy={d.y}
              r={radius(d.value.max)}
            />
          ))}
          {labels.map((l) => (
            <text key={l.slug} className="name" x={l.x} y={l.y} textAnchor={l.end ? 'end' : 'start'}>{l.text}</text>
          ))}
        </svg>

        <ul className="legend" aria-label="점의 색">
          {LEVELS.map((l) => <li key={l}><i className={LEVEL_CLASS[l]} />{l}</li>)}
          <li>큰 점일수록 사람이 많아요</li>
        </ul>

        {steps.length > 1 && (
          <div className="time">
            <button type="button" onClick={() => { if (!playing && step + 1 >= steps.length) setStep(0); setPlaying(!playing); }}>
              {playing ? '멈춤' : '돌려보기'}
            </button>
            <label>
              <span><b>{when}</b> {at === null ? `${clock(oldest)}에 잰 값` : '예측'}</span>
              <input
                type="range" min={0} max={steps.length - 1} value={step}
                aria-valuetext={when}
                onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }}
              />
            </label>
          </div>
        )}
      </div>

      {pick && (
        <div className="wrap">
          <Link className="picked" href={`/place/${encodeURIComponent(pick.slug)}`} prefetch={false}>
            <span><strong>{nameOf(pick)}</strong><small>{pick.value.level}, {when}{at !== null && ' 예측'}</small></span>
            <span className="num">{about(pick.value)}<small>자세히 보기</small></span>
          </Link>
        </div>
      )}

      {!theme && findings}

      {mine.length > 0 && (
        <section className="wrap list">
          <h2>저장한 곳, {when}</h2>
          <ul className="rows">
            {mine.map((d) => (
              <li key={d.slug}>
                <Link href={`/place/${encodeURIComponent(d.slug)}`} prefetch={false}>
                  <i className={LEVEL_CLASS[d.value.level]} />
                  <span><strong>{d.name}</strong></span>
                  <span className="num">{about(d.value)}<small>{d.value.level}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="wrap list">
        <div className="head">
          <h2>{theme ? theme.title : reasons.size ? 'AI가 추천한 곳' : '놀러 갈 곳'}, {when}</h2>
          <div className="toggle" role="group" aria-label="순서">
            <button type="button" aria-pressed={!busy} onClick={() => setBusy(false)}>덜 붐비는</button>
            <button type="button" aria-pressed={busy} onClick={() => setBusy(true)}>붐비는</button>
          </div>
        </div>
        <ul className="rows">
          {order.slice(0, theme ? 10 : SHOWN).map((d) => (
            <li key={d.slug}>
              <Link href={`/place/${encodeURIComponent(d.slug)}${nameOf(d) !== d.name ? `?from=${encodeURIComponent(nameOf(d))}` : ''}`} prefetch={false}>
                <i className={LEVEL_CLASS[d.value.level]} />
                <span>
                  <strong>{nameOf(d)}</strong>
                  {nameOf(d) !== d.name && <small>{d.name} 일대 값이에요</small>}
                  {shutNow(d) && <small>이때는 문을 닫아요</small>}
                </span>
                <span className="num">{about(d.value)}<small>{d.value.level}</small></span>
              </Link>
              <Why name={nameOf(d)} reasons={reasons.get(d.slug) ?? []} />
            </li>
          ))}
        </ul>
        {theme && !order.length && <p>이번 주 추천에는 사람 수를 알 수 있는 곳이 없어요.</p>}
      </section>

      {theme && findings}
    </div>
  );
}
