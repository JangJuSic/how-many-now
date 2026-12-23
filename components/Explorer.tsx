'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { about, clock, crowdAt, hour, levelRank, LEVELS, type Crowd, type Level } from '../lib/crowd.ts';
import { HAN_RIVER, MAP, radius, SEOUL } from '../lib/map.ts';
import { skyAt } from '../lib/sky.ts';
import { useSaved } from './saved.ts';

export type Dot = { slug: string; name: string; x: number; y: number; crowd: Crowd };
export type ThemePick = { slug: string; name: string; ais: number };
export type Theme = { key: string; chip: string; title: string; total: number; picks: ThemePick[] };

const LEVEL_CLASS: Record<Level, string> = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' };
const SHOWN = 5;

type Props = { dots: Dot[]; themes: Theme[]; start?: string; now: number };

export function Explorer({ dots, themes, start, now }: Props) {
  const [key, setKey] = useState(start);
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

  const theme = themes.find((t) => t.key === key);
  const picks = useMemo(() => new Map(theme?.picks.map((p) => [p.slug, p])), [theme]);
  const shown = dots
    .map((d) => ({ ...d, value: crowdAt(d.crowd, at) }))
    .filter((d): d is Dot & { value: NonNullable<ReturnType<typeof crowdAt>> } => !!d.value);
  const active = theme ? shown.filter((d) => picks.has(d.slug)) : shown;
  const calm = [...active].sort((a, b) => levelRank(a.value.level) - levelRank(b.value.level) || a.value.max - b.value.max);
  const order = busy ? [...calm].reverse() : calm;
  const pick = shown.find((d) => d.slug === picked);
  const nameOf = (d: Dot) => picks.get(d.slug)?.name ?? d.name;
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

  const chooseTheme = (e: React.MouseEvent, next?: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setKey(next);
    setPicked(undefined);
    window.history.replaceState(null, '', next ? `/go/${encodeURIComponent(next)}` : '/');
  };

  const when = at === null ? '지금' : hour(at);
  const oldest = Math.min(...dots.map((d) => d.crowd.at));

  return (
    <div className="explorer" data-sky={skyAt(at ?? now)}>
      <div className="wrap">
        {themes.length > 0 && (
          <nav className="chips" aria-label="어떤 날이에요?">
            <a href="/" aria-current={!theme || undefined} onClick={(e) => chooseTheme(e)}>전체</a>
            {themes.map((t) => (
              <a key={t.key} href={`/go/${encodeURIComponent(t.key)}`} aria-current={t.key === key || undefined} onClick={(e) => chooseTheme(e, t.key)}>
                {t.chip}
              </a>
            ))}
          </nav>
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

      <section className="wrap list">
        <div className="head">
          <h2>{theme ? theme.title : '놀러 갈 곳'}, {when}</h2>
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
                  {theme && <small>AI {theme.total}곳 중 {picks.get(d.slug)?.ais}곳이 추천</small>}
                  {nameOf(d) !== d.name && <small>{d.name} 일대 값이에요</small>}
                </span>
                <span className="num">{about(d.value)}<small>{d.value.level}</small></span>
              </Link>
            </li>
          ))}
        </ul>
        {theme && !order.length && <p>이번 주 추천에는 사람 수를 알 수 있는 곳이 없어요.</p>}
      </section>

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
    </div>
  );
}
