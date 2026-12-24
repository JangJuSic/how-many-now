'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Air } from '../lib/air.ts';
import { about, clock, crowdAt, hour, levelRank, type Crowd } from '../lib/crowd.ts';
import { CHECKED, doorsAt, sayHours } from '../lib/doors.ts';
import { band, bestOrder, betterStart, compare, doorsIn, firstChange, kmBetween, levelsIn, planQuery, route, sayLevels, scoreOf, valuesOf, type Crowds, type Stop, type Value } from '../lib/flow.ts';
import type { Answer } from '../lib/outing.ts';
import { Picture } from './Picture.tsx';
import { useMeetings } from './promises.ts';
import { Share } from './Share.tsx';
import { mapUrl } from './Why.tsx';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;
const NTH = ['첫 번째', '두 번째', '세 번째'];

// 그림의 자리. 글자 크기가 휴대폰에서 1배로 보이도록 상자 너비에 맞췄다.
const W = 352;
const LEFT = 42;
const ROW = 27;
const TOP = 18;
const yOf = (row: number) => TOP + row * ROW;

type Point = { x: number; y: number };

const withParticle = (name: string) => (/[가-힣]$/.test(name) ? `${name}${(name.charCodeAt(name.length - 1) - 0xac00) % 28 ? '이' : '가'}` : `${name}가`);
const distance = (km: number) => (km < 1 ? `${Math.max(1, Math.round(km * 10)) * 100}m` : `${Number(km.toFixed(1))}km`);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 점과 길이 새 자리로 미끄러진다. 움직임을 줄인 기기에서는 바로 옮긴다. */
function useSlide(target: Point[]) {
  const [points, setPoints] = useState(target);
  const now = useRef(target);
  const key = target.map((p) => `${p.x},${p.y}`).join(' ');
  useEffect(() => {
    const from = now.current;
    const put = (p: Point[]) => { now.current = p; setPoints(p); };
    if (from.length !== target.length || reduced()) return put(target);
    let frame = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 620);
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      put(target.map((p, i) => ({ x: from[i].x + (p.x - from[i].x) * e, y: from[i].y + (p.y - from[i].y) * e })));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // key가 target의 값을 모두 담는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return points;
}

/** 순서대로 색칠한 칸. 처음 순서와 지금 순서를 나란히 견준다. */
const Cells = ({ values, shut }: { values: (Value | undefined)[]; shut: boolean[] }) => (
  <span className="cells">{values.map((v, i) => <i key={i} className={shut[i] ? 'shut' : v && LEVEL_CLASS[v.level]} />)}</span>
);

type Props = {
  stops: Stop[];
  times: number[];
  hours: number[];
  crowds: Crowds;
  /** 직접 바꿔 넣을 수 있는 곳 */
  places: Stop[];
  /** 이 순서가 나온 AI 답. 받은 계획이면 없다. */
  answer?: Answer;
  /** 서버가 먼저 받아 둔 먼지 값 */
  air: Record<string, Air>;
  now: number;
};

export function Flow({ stops: given, times: givenTimes, hours, crowds, places, answer, air: givenAir, now }: Props) {
  const [stops, setStops] = useState(given);
  const [order, setOrder] = useState(() => given.map((_, i) => i));
  const [times, setTimes] = useState(givenTimes);
  const [air, setAir] = useState(givenAir);
  const meetings = useMeetings();
  const chart = useRef<SVGSVGElement>(null);
  const drag = useRef<number | undefined>(undefined);
  const help = useId();

  // 먼지는 장소를 바꿀 때마다 새로 받는다. 못 받으면 모른다고 적는다.
  const missing = stops.map((s) => s.slug).filter((slug) => !air[slug]).join(',');
  useEffect(() => {
    if (!missing) return;
    let gone = false;
    for (const slug of missing.split(','))
      fetch(`/air/${encodeURIComponent(slug)}`).then((r) => r.json()).catch(() => ({})).then((a: Air) => { if (!gone) setAir((old) => ({ ...old, [slug]: a })); });
    return () => { gone = true; };
  }, [missing]);
  const measuredAir = [...new Set(stops.flatMap((s) => air[s.slug]?.at ?? []))];

  const wide = (W - LEFT) / stops.length;
  const xOf = (col: number) => LEFT + wide * (col + 0.5);
  const bands = useMemo(
    () => stops.map((s, col) => band(hours.map((t) => crowds[s.slug] && crowdAt(crowds[s.slug], t)), LEFT + wide * (col + 0.5), yOf, Math.min(46, wide / 2 - 6))),
    [stops, hours, crowds, wide],
  );
  const points = useSlide(order.map((s, i) => ({ x: xOf(s), y: yOf(hours.indexOf(times[i])) })));

  const picked = stops.map((_, i) => i);
  const values = valuesOf(stops, crowds, order, times);
  const before = valuesOf(stops, crowds, picked, times);
  const shutAt = (o: number[]) => o.map((s, i) => doorsAt(stops[s].name, times[i]).state === 'closed');
  const shut = shutAt(order);
  const shutBefore = shutAt(picked);
  const counts = scoreOf(stops, crowds, order, times);
  const beforeCounts = scoreOf(stops, crowds, picked, times);
  const best = bestOrder(stops, crowds, times);
  const better = compare(best.counts, counts) < 0;
  const changed = order.some((s, i) => s !== i);
  const change = firstChange(levelsIn(beforeCounts), levelsIn(counts));
  const doors = compare(doorsIn(counts), doorsIn(beforeCounts));
  const helped = !better && changed && !shut.includes(true) && (doors < 0 || (doors === 0 && !!change && change.to < change.from));
  const later = better ? undefined : betterStart(stops, crowds, hours, times, counts);
  const laterChange = later && firstChange(levelsIn(counts), levelsIn(later.counts));
  const opens = !!later && later.counts[0] < counts[0];
  const own = stops !== given;
  const plan = planQuery(stops, order, times);
  const kept = order.every((s, i) => meetings.has(stops[s].slug, times[i]));
  const measured = Math.max(...stops.map((s) => crowds[s.slug]?.at ?? 0));

  const closed = order.flatMap((s, i) => (shut[i] ? [stops[s].name] : []));
  const title = closed.length
    ? <>{answer && !own && !changed ? 'AI 답의 순서로 가면' : '이 순서로 가면'}<br />{closed.length === 1 ? `${withParticle(closed[0])} 닫혀 있어요` : `${closed.length === 2 ? '두' : '세'} 곳이 닫혀 있어요`}</>
    : helped && doors < 0
    ? <>순서만 바꾸면<br />문 닫는 때를 피해요</>
    : helped && change
    ? order.every((s, i) => { const was = before[s]; const is = values[i]; return was && is && levelRank(is.level) < levelRank(was.level); })
      ? <>순서만 바꾸면<br />{stops.length === 3 ? '셋' : '둘'} 다 덜 붐벼요</>
      : <>순서만 바꾸면<br />{change.level}이 {change.from}곳에서 {change.to}곳으로</>
    : better
      ? <>{answer && !own && !changed ? 'AI 답의 순서로 가면' : '이 순서로 가면'}<br />{sayLevels(values)}</>
      : <>이 시각에는<br />이 순서가 가장 나아요</>;

  /** i번째로 가는 곳을 col 자리와 바꾼다. */
  const swap = (i: number, col: number) =>
    setOrder((o) => (col < 0 || col >= o.length || o[i] === col ? o : o.map((s, n) => (n === i ? col : s === col ? o[i] : s))));
  /** 앞뒤 약속과 겹치지 않는 시각으로만 옮긴다. */
  const move = (i: number, row: number) =>
    setTimes((old) => {
      const low = i ? hours.indexOf(old[i - 1]) + 1 : 0;
      const high = i < old.length - 1 ? hours.indexOf(old[i + 1]) - 1 : hours.length - 1;
      const t = hours[Math.max(low, Math.min(high, row))];
      return t === undefined || t === old[i] ? old : old.map((x, n) => (n === i ? t : x));
    });
  const pull = (e: PointerEvent) => {
    if (drag.current === undefined || !chart.current) return;
    const box = chart.current.getBoundingClientRect();
    const scale = W / box.width;
    swap(drag.current, Math.max(0, Math.min(stops.length - 1, Math.floor(((e.clientX - box.left) * scale - LEFT) / wide))));
    move(drag.current, Math.round(((e.clientY - box.top) * scale - TOP) / ROW));
  };
  const press = (e: KeyboardEvent, i: number) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    if (step[0]) swap(i, order[i] + step[0]);
    else move(i, hours.indexOf(times[i]) + step[1]);
  };
  const replace = (i: number, key: string) => {
    const next = [...(answer?.rest ?? []), ...given, ...places].find((p) => p.key === key);
    if (next) setStops((old) => old.map((s, n) => (n === order[i] ? next : s)));
  };
  const others = (i: number) => (s: Stop) => s.key === stops[order[i]].key || !stops.some((x) => x.slug === s.slug);
  const fromAnswer = answer ? [...answer.stops, ...answer.rest] : given;
  const words = order.map((s, i) => `${hour(times[i])} ${stops[s].name}`).join(', ');

  return (
    <article className="flow">
      <div className="look">
        <h2 aria-live="polite">{title}</h2>
        {answer && !own && (
          <p className="source">“{answer.asked}”에 대한 {answer.ai}의 답이에요. <span className="wk">출처: <a href={answer.url}>GenRank.com 원문</a> ({answer.week})</span></p>
        )}
        {!better && closed.length > 0 && <p className="source">이 시각에는 순서를 바꿔도 문 연 때에 다 갈 수 없어요. 시각이나 갈 곳을 바꿔 보세요.</p>}
        {better && <div className="actions"><button type="button" onClick={() => setOrder(best.order)}>{closed.length && best.counts[0] < counts[0] ? '문 연 때 가는 순서로 바꾸기' : '덜 붐비는 순서로 바꾸기'}</button></div>}
        {changed && (
          <p className="score">
            <span>처음 순서 <Cells values={before} shut={shutBefore} /></span><span>이 순서 <Cells values={values} shut={shut} /></span>
            <span className="hidden">{change ? `${change.level}이 ${change.from}곳에서 ${change.to}곳이 됐어요` : '붐비는 정도는 같아요'}</span>
            <button type="button" className="plain" onClick={() => setOrder(picked)}>되돌리기</button>
          </p>
        )}
        <div className="pic">
          <div className="names" style={{ paddingLeft: `${(LEFT / W) * 100}%` }} aria-hidden="true">{stops.map((s) => <b key={s.key} className={s.name.length > 6 ? 'long' : undefined}>{s.name}</b>)}</div>
        <svg ref={chart} viewBox={`0 0 ${W} ${yOf(hours.length - 1) + TOP}`} role="group" aria-label={`시각별로 붐비는 정도와 가는 순서. ${words}`}>
          {hours.map((t, row) => (
            <g key={t}>
              <path className="rule" d={`M${LEFT - 4} ${yOf(row)}H${W}`} />
              <text className={times.includes(t) ? 'hr on' : 'hr'} x="4" y={yOf(row) + 4.5}>{hour(t).replace(/^(오전|오후) /, '')}</text>
            </g>
          ))}
          {bands.map((parts, col) => parts.map((p, i) => <path key={`${col} ${i}`} className={`band ${doorsAt(stops[col].name, hours[p.row]).state === 'closed' ? 'shut' : LEVEL_CLASS[p.level]}`} d={p.d} />))}
          <path className="way under" d={route(points)} />
          <path className="way" d={route(points)} />
          {points.map((p, i) => (
            <g
              key={i} className="dot-stop" role="button" tabIndex={0} transform={`translate(${p.x} ${p.y})`}
              aria-label={`${NTH[i]}, ${hour(times[i])} ${stops[order[i]].name}, ${shut[i] ? '문 닫음' : values[i]?.level ?? '모름'}`} aria-describedby={help}
              onKeyDown={(e) => press(e, i)}
              onPointerDown={(e) => { drag.current = i; e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={pull} onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}
            >
              <circle className="grab" r="24" /><circle r="14.5" /><text y="5.5">{i + 1}</text>
            </g>
          ))}
        </svg>
        </div>
        <p className="key" id={help}><span>넓을수록 사람이 많고 진할수록 붐벼요.</span> {hours.some((t) => stops.some((s) => doorsAt(s.name, t).state === 'closed')) && <span>회색은 문 닫은 때예요.</span>} <span>번호를 끌면 순서와 시각이 바뀌어요.</span></p>
      </div>

      <div className="do">
        <table className="air">
          <caption><b>지금 먼지와 날씨</b> <small>{measuredAir.length ? `${measuredAir.join(', ')}에 잰 값` : '불러오는 중'}</small></caption>
          <thead><tr><th scope="col"><span className="hidden">장소</span></th><th scope="col">미세먼지</th><th scope="col">초미세먼지</th><th scope="col">날씨</th></tr></thead>
          <tbody>
            {order.map((s) => {
              const a = air[stops[s].slug];
              const cell = (d?: { label: string; value: number }) => (d ? <><b>{d.label}</b><small>{d.value}</small></> : a ? '모름' : '…');
              return (
                <tr key={stops[s].key}>
                  <th scope="row">{stops[s].name}</th>
                  <td>{cell(a?.dust)}</td>
                  <td>{cell(a?.fine)}</td>
                  <td>{a?.temp !== undefined ? <><b>{a.temp}도</b><small>{!a.rain ? '' : a.rain === '없음' ? '비·눈 안 옴' : a.rain}</small></> : a ? '모름' : '…'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <ol className="stops">
          {order.map((s, i) => {
            const v = values[i];
            const door = doorsAt(stops[s].name, times[i]);
            return (
              <li key={i}>
                <i>{i + 1}</i>
                <span>
                  <span className="pair">
                  <select aria-label={`${NTH[i]} 시각`} value={times[i]} onChange={(e) => move(i, hours.indexOf(Number(e.target.value)))}>
                    {hours.map((t) => <option key={t} value={t} disabled={(i > 0 && t <= times[i - 1]) || (i < times.length - 1 && t >= times[i + 1])}>{hour(t)}</option>)}
                  </select>
                  <select aria-label={`${NTH[i]} 갈 곳`} className="where" value={stops[s].key} onChange={(e) => replace(i, e.target.value)}>
                    <optgroup label={answer ? '이 AI 답에 나온 곳' : '받은 계획'}>{fromAnswer.filter(others(i)).map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</optgroup>
                    <optgroup label="서울의 다른 놀 곳">{places.filter((p) => !fromAnswer.some((f) => f.slug === p.slug)).filter(others(i)).map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</optgroup>
                  </select>
                  </span>
                  {i > 0 && <small>앞 장소에서 직선으로 {distance(kmBetween(stops[order[i - 1]], stops[s]))}</small>}
                  {door.state !== 'free' && <small className="open">{sayHours(door)}{door.url && <> <a href={door.url} target="_blank" rel="noreferrer">공식 안내</a></>}{door.note && <span>{door.note}</span>}</small>}
                </span>
                <span className={`level ${shut[i] ? 'shut' : v ? LEVEL_CLASS[v.level] : ''}`}>{shut[i] ? <><b>문 닫음</b><small>{door.dayOff ? '쉬는 날' : '이 시각'}</small></> : v ? <><b>{v.level}</b><small>{about(v)}</small></> : <b>{times[i] < now ? '지난 시각' : '모름'}</b>}</span>
              </li>
            );
          })}
        </ol>
        <p className="note">붐비는 정도와 사람 수는 고른 시각의 예측이에요. 여는 시간은 {CHECKED}에 확인했어요.</p>
        {later && (opens || laterChange?.level.includes('붐빔')) && (
          <button type="button" className="plain later" onClick={() => { setOrder(later.order); setTimes(later.times); }}>
            {Math.abs(hours[hours.indexOf(times[0]) + later.shift] - times[0]) / 3600e3}시간 {later.shift < 0 ? '일찍' : '늦게'} 나서면 {opens ? (later.counts[0] ? '닫힌 곳이 줄어요' : '모두 문 연 때에 가요') : laterChange && `${laterChange.level}이 ${laterChange.from}곳에서 ${laterChange.to}곳으로 줄어요`}
          </button>
        )}
        {!better && !closed.length && (
          <div className="actions">
            <Share path={`/plan?${plan}`} text={`${words} 순서로 가자. 사람이 덜 몰리는 순서래. (서울시 예측)`}>이 순서로 보내기</Share>
            <a
              href={`/plan/alarm?${plan}`} download="plan.ics"
              onClick={() => order.forEach((s, i) => { const v = values[i]; if (v && !meetings.has(stops[s].slug, times[i])) meetings.toggle({ slug: stops[s].slug, name: stops[s].name, at: times[i], seen: v.min || v.max, level: v.level }); })}
            >
              {kept ? '알림 받았어요' : '1시간 전 알림'}
            </a>
          </div>
        )}
        <details className="extra">
          <summary>더 보기</summary>
          <ul>
            <li><Picture src={`/plan/card?${plan}`} /></li>
            {order.map((s) => (
              <li key={stops[s].key}><Link href={`/place/${encodeURIComponent(stops[s].slug)}`} prefetch={false}>{stops[s].name} 자세히</Link><a href={mapUrl(stops[s].name)} target="_blank" rel="noreferrer">가는 길</a></li>
            ))}
          </ul>
          <p>
            {answer && !own && 'AI 답에 나온 서울의 놀 곳 중 서로 가장 가까운 세 곳을, 답에 나온 순서 그대로 놓았어요. AI가 이 순서로 가라고 한 것은 아니에요. AI 답 목록은 순서를 바꾸면 많이 달라지는 답부터예요. '}
            가능한 순서를 모두 견줘서 문 닫은 때에 걸리지 않고 ‘붐빔’이 가장 적은 순서를 골라요. 같으면 ‘약간 붐빔’이 적은 순서, 그것도 같으면 덜 움직이는 순서예요.
            사람 수는 그 장소가 있는 구역 전체의 값이고, {measured ? `${clock(measured)}에 잰 자료로 만든 ` : ''}서울시의 예측이에요. 먼지의 단위는 ㎍/㎥예요. 문 닫기 한 시간 전부터는 닫힌 것으로 보고, 여는 시간을 확인하지 못한 곳은 저녁에 권하지 않아요. 이동 시간은 넣지 않았고, 여는 시간은 그날 바뀔 수 있으니 나서기 전에 공식 안내를 보세요.
          </p>
        </details>
      </div>
    </article>
  );
}

/** AI 답을 고르면 그 답의 세 곳으로 바뀐다. */
export function Answers({ answers, ...rest }: { answers: Answer[] } & Omit<Props, 'stops' | 'answer'>) {
  const [id, setId] = useState(answers[0].id);
  const answer = answers.find((a) => a.id === id) ?? answers[0];
  return (
    <>
      <p className="which">
        <label htmlFor="which">AI 답 고르기</label>
        <select id="which" value={id} onChange={(e) => setId(e.target.value)}>
          {[...new Set(answers.map((a) => a.asked))].map((asked) => (
            <optgroup key={asked} label={asked}>
              {answers.filter((a) => a.asked === asked).map((a) => <option key={a.id} value={a.id}>{a.ai}: {a.stops.map((s) => s.name).join(', ')}</option>)}
            </optgroup>
          ))}
        </select>
      </p>
      <Flow key={id} {...rest} stops={answer.stops} answer={answer} />
    </>
  );
}
