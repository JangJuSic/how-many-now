import { doorsAt, riskyAt } from './doors.ts';
import { crowdAt, levelRank, LEVELS, type Crowd, type Level, type Range } from './crowd.ts';

/** 하루에 갈 곳. 자리(열)는 고른 순서대로 두고, 가는 순서만 바꾼다. */
export type Stop = { slug: string; name: string; lat: number; lng: number; /** 주소에 담는 이름. 구역 안의 한 곳이면 그 이름이다. */ key: string };
export type Value = Range & { level: Level };
export type Crowds = Record<string, Crowd>;

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const kst = (ms: number) => new Date(ms + 9 * HOUR);
const hourOf = (ms: number) => kst(ms).getUTCHours();
const dayOf = (ms: number) => Math.floor((ms + 9 * HOUR) / DAY);

/** 예측이 있는 시각 중 나들이할 만한 때(오전 7시~밤 11시). 오늘 세 시간이 안 남았으면 내일 아침이다. */
export function hoursOf(crowds: Crowd[]): number[] {
  const all = [...new Set(crowds.flatMap((c) => c.forecast.map((f) => f.at)))].filter((t) => hourOf(t) >= 7).sort((a, b) => a - b);
  const days = [...new Set(all.map(dayOf))].map((d) => all.filter((t) => dayOf(t) === d));
  return days.find((d) => d.length >= 3) ?? days.at(-1) ?? [];
}

/** 처음 보여줄 시각들. 나서는 시각부터 두 시간 간격, 시간이 모자라면 한 시간 간격이다. */
export function firstTimes(hours: number[], start: number, count: number): number[] {
  const from = Math.max(0, hours.findIndex((t) => hourOf(t) >= start));
  for (const [begin, gap] of [[from, 2], [0, 2], [from, 1], [0, 1]]) {
    const times = Array.from({ length: count }, (_, i) => hours[begin + i * gap]);
    if (times.every((t) => t !== undefined)) return times;
  }
  return hours.slice(0, count);
}

const orders = (n: number): number[][] =>
  n === 0 ? [[]] : orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)]));

/** order[i]는 i번째로 가는 곳의 자리 */
export const valuesOf = (stops: Stop[], crowds: Crowds, order: number[], times: number[]): (Value | undefined)[] =>
  order.map((s, i) => crowds[stops[s].slug] && crowdAt(crowds[stops[s].slug], times[i]));

/** 단계마다 몇 곳인지. 붐빔이 맨 앞이고, 값을 모르는 곳은 따로 센다. */
export const countLevels = (values: (Value | undefined)[]) => [
  values.filter((v) => !v).length,
  ...[...LEVELS].reverse().map((l) => values.filter((v) => v?.level === l).length),
];

/** 순서 하나의 성적. 문 닫은 곳, 여는 시간을 모르는 저녁, 그다음이 붐비는 단계다. */
export const scoreOf = (stops: Stop[], crowds: Crowds, order: number[], times: number[]) => [
  order.filter((s, i) => doorsAt(stops[s].name, times[i]).state === 'closed').length,
  order.filter((s, i) => riskyAt(stops[s].name, times[i])).length,
  ...countLevels(valuesOf(stops, crowds, order, times)),
];
export const doorsIn = (score: number[]) => score.slice(0, 2);
export const levelsIn = (score: number[]) => score.slice(2);

/** 0보다 작으면 a가 낫다. 앞에 있는 수부터 줄인다. */
export function compare(a: number[], b: number[]) {
  const i = a.findIndex((n, k) => n !== b[k]);
  return i < 0 ? 0 : a[i] - b[i];
}

export const kmBetween = (a: Stop, b: Stop) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 88);
export const walk = (stops: Stop[], order: number[]) => order.slice(1).reduce((sum, s, i) => sum + kmBetween(stops[order[i]], stops[s]), 0);

/** 모든 순서를 견줘, 문 닫은 때를 피하면서 가장 덜 붐비는 것을 고른다. 똑같이 붐비면 덜 움직이는 순서다. */
export function bestOrder(stops: Stop[], crowds: Crowds, times: number[]) {
  return orders(stops.length)
    .map((order) => ({ order, counts: scoreOf(stops, crowds, order, times), km: walk(stops, order) }))
    .sort((a, b) => compare(a.counts, b.counts) || (Math.abs(a.km - b.km) > 0.01 ? a.km - b.km : a.order.join().localeCompare(b.order.join())))[0];
}

/** 나서는 시각을 세 시간 안에서 옮겨 더 줄일 수 있으면, 가장 많이 줄고 가장 조금 옮기는 것 */
export function betterStart(stops: Stop[], crowds: Crowds, hours: number[], times: number[], now: number[]) {
  const from = times.map((t) => hours.indexOf(t));
  if (from.includes(-1)) return undefined;
  const found = hours.flatMap((_, h) => {
    const shift = h - from[0];
    const moved = from.map((f) => hours[f + shift]);
    if (!shift || Math.abs(shift) > 3 || moved.some((t) => t === undefined)) return [];
    // 나들이하기 이른 오전 10시 전으로는 당기지 않는다.
    if (shift < 0 && hourOf(moved[0]) < 10) return [];
    const best = bestOrder(stops, crowds, moved);
    return compare(best.counts, now) < 0 ? [{ ...best, times: moved, shift }] : [];
  });
  return found.sort((a, b) => compare(a.counts, b.counts) || Math.abs(a.shift) - Math.abs(b.shift)).at(0);
}

const COUNT = ['', '한 곳', '두 곳', '세 곳'];
const SAY: Record<Level, string> = { 붐빔: '붐벼요', '약간 붐빔': '약간 붐벼요', 보통: '보통이에요', 여유: '여유로워요' };

/** "세 곳 다 붐벼요", "두 곳이 붐벼요" */
export function sayLevels(values: (Value | undefined)[]) {
  const known = values.filter((v): v is Value => !!v);
  if (!known.length) return '몇 명일지 몰라요';
  const worst = LEVELS[Math.max(...known.map((v) => levelRank(v.level)))];
  const n = known.filter((v) => v.level === worst).length;
  return `${n === values.length ? `${COUNT[n]} 다` : `${COUNT[n]}이`} ${SAY[worst]}`;
}

/** 두 계획에서 처음으로 수가 달라지는 단계. "붐빔 2곳 → 0곳" */
export function firstChange(before: number[], after: number[]) {
  const i = before.findIndex((n, k) => n !== after[k]);
  return i < 1 ? undefined : { level: [...LEVELS].reverse()[i - 1], from: before[i], to: after[i] };
}

/** 답에 나온 곳 가운데 서로 가장 가까운 세 곳. 답에 나온 순서는 그대로 둔다. */
export function nearestThree<T extends Stop>(stops: T[], most: number): T[] | undefined {
  let found: { three: T[]; km: number } | undefined;
  for (let a = 0; a < stops.length; a++)
    for (let b = a + 1; b < stops.length; b++)
      for (let c = b + 1; c < stops.length; c++) {
        const three = [stops[a], stops[b], stops[c]];
        const legs = [kmBetween(three[0], three[1]), kmBetween(three[1], three[2]), kmBetween(three[0], three[2])];
        const km = Math.max(...legs);
        // 300m 안은 같은 자리를 다른 이름으로 부르는 구역이다.
        if (Math.min(...legs) > 0.3 && km <= most && (!found || km < found.km)) found = { three, km };
      }
  return found?.three;
}

/** 주소에 담는 계획. 장소와 시각만 담고 사람 수는 열 때마다 새로 받는다. */
export const planQuery = (stops: Stop[], order: number[], times: number[]) =>
  `p=${order.map((s) => encodeURIComponent(stops[s].key)).join(',')}&t=${times.join(',')}`;

export function readPlan(p: unknown, t: unknown, now: number): { keys: string[]; times: number[] } | undefined {
  if (typeof p !== 'string' || typeof t !== 'string') return undefined;
  const keys = p.split(',');
  const times = t.split(',').map(Number);
  const ok =
    keys.length >= 2 && keys.length <= 3 && keys.length === times.length && new Set(keys).size === keys.length &&
    times.every((x, i) => Number.isInteger(x) && x % HOUR === 0 && Math.abs(x - now) < 2 * DAY && (i === 0 || x > times[i - 1]));
  return ok ? { keys, times } : undefined;
}

/** 시각이 아래로 흐르는 띠. 넓이는 그곳에서 가장 많을 때와 견준 사람 수다. */
export function band(values: (Value | undefined)[], x: number, y: (row: number) => number, half: number) {
  const tall = (y(1) - y(0)) * 0.86;
  const r = tall / 7;
  const most = Math.max(...values.map((v) => v?.max ?? 0), 1);
  const n = (v: number) => Number(v.toFixed(1));
  return values.flatMap((v, i) => {
    if (!v) return [];
    const w = Math.max(8, (v.max / most) * half);
    const side = n(tall - 2 * r);
    const c = `a${n(r)} ${n(r)} 0 0 1`;
    return [{
      level: v.level,
      row: i,
      d: `M${n(x - w + r)} ${n(y(i) - tall / 2)}h${n(2 * (w - r))}${c} ${n(r)} ${n(r)}v${side}${c} ${n(-r)} ${n(r)}h${n(-2 * (w - r))}${c} ${n(-r)} ${n(-r)}v${n(-side)}${c} ${n(r)} ${n(-r)}Z`,
    }];
  });
}

/** 한 곳을 t에 가게 바꾼 계획. 그 시각에 가던 곳이 있으면 둘이 시각을 맞바꾸고, 순서는 늘 이른 시각부터다. */
export function visitAt(order: number[], times: number[], stop: number, t: number) {
  const was = times[order.indexOf(stop)];
  const plan = order
    .map((s, i) => ({ s, t: s === stop ? t : times[i] === t ? was : times[i] }))
    .sort((a, b) => a.t - b.t);
  return { order: plan.map((p) => p.s), times: plan.map((p) => p.t) };
}

/** 가는 곳을 잇는 한 줄 */
export function route(points: { x: number; y: number }[]) {
  const n = (v: number) => Number(v.toFixed(1));
  return points.map((p, i) => {
    if (!i) return `M${n(p.x)} ${n(p.y)}`;
    const a = points[i - 1];
    const bend = (p.y - a.y) * 0.55;
    return `C${n(a.x)} ${n(a.y + bend)} ${n(p.x)} ${n(p.y - bend)} ${n(p.x)} ${n(p.y)}`;
  }).join('');
}
