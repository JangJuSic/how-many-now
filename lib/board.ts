import { AGES, crowdAt, hour, LEVELS, levelRank, type Crowd, type Level, type Range } from './crowd.ts';
import type { Air } from './air.ts';
import type { Dusts } from './dust.ts';
import { doorsAt } from './doors.ts';
import { firstTimes } from './flow.ts';
import { report } from './paper.ts';
import { SPOTS, spotOf, type Spot } from './spots.ts';

const HOUR = 3600e3;
const HALF = HOUR / 2;

/** AI의 말 하나와 그 출처 */
export type Told = { claim: string; text: string; ai: string; asked: string; source: string; week: string; url: string; entityUrl?: string };

/** 네 화면이 함께 쓰는 자료. 구역마다 지금 값 다음에 시각별 예측이 온다. */
export type Board = {
  /** 자료를 모은 시각 */
  now: number;
  /** 사람 수를 잰 시각 */
  measured?: number;
  /** 예측이 있는 정시. 한 시간 간격이다. */
  hours: number[];
  /** 단계 번호를 이은 글자(값이 없으면 -), 많게 잡은 사람 수, 적게 잡은 사람 수, 지금의 나이대 비율(%) */
  zones: Record<string, [string, number[], number[], number[]?]>;
  airs: Record<string, Air>;
  told: Record<string, Told>;
  /** 시각별 먼지 예보. 못 받으면 없다. */
  dusts?: Dusts;
  /** AI의 말을 언제 새로 받았는지 */
  news?: string;
  /** 사람 수가 아직 안 왔거나(waiting) 못 받았을 때(down) */
  state?: 'waiting' | 'down';
};

/** 고르는 시각(ms). 0은 지금이다. */
export type At = number;
export type Value = Range & { level: Level };
export type Visit = { name: string; at: At };

export function packCrowds(crowds: Record<string, Crowd>, now: number): Pick<Board, 'measured' | 'hours' | 'zones'> {
  const all = Object.values(crowds);
  const times = all.flatMap((c) => c.forecast.map((f) => f.at)).filter((t) => t > now);
  const from = Math.min(...times);
  const hours = times.length ? Array.from({ length: Math.round((Math.max(...times) - from) / HOUR) + 1 }, (_, i) => from + i * HOUR) : [];
  const zones = Object.fromEntries(Object.entries(crowds).map(([slug, c]): [string, Board['zones'][string]] => {
    const row = [null, ...hours].map((at) => crowdAt(c, at));
    return [slug, [row.map((v) => (v ? levelRank(v.level) : '-')).join(''), row.map((v) => v?.max ?? 0), row.map((v) => v?.min ?? 0), c.rates]];
  }));
  return { measured: all.length ? Math.max(...all.map((c) => c.at)) : undefined, hours, zones };
}

/** 고를 수 있는 시각: 지금, 그리고 예측이 있는 동안 30분마다 */
export const slotsOf = ({ hours }: Board): At[] => [0, ...hours.flatMap((h, i) => (i < hours.length - 1 ? [h, h + HALF] : [h]))];

/** 그 시각의 자리. 30분은 앞 정시의 예측을 쓴다. */
const seat = (board: Board, at: At) => (at ? board.hours.findIndex((h) => at >= h && at < h + HOUR) + 1 : 0);

function valueIn(board: Board, slug: string, i: number): Value | undefined {
  const zone = board.zones[slug];
  const rank = zone?.[0][i];
  return rank && rank !== '-' ? { level: LEVELS[Number(rank)], max: zone[1][i], min: zone[2][i] } : undefined;
}
export const valueAt = (board: Board, spot: Spot, at: At) => (at && !seat(board, at) ? undefined : valueIn(board, spot.slug, seat(board, at)));
export const isShut = (board: Board, spot: Spot, at: At) => doorsAt(spot.door, at || board.now).state === 'closed';
/** 나이대마다 대략 몇 명인지. 예측에는 나이가 없어서 지금의 비율로 나눈다. */
export function agesAt(board: Board, spot: Spot, at: At) {
  const rates = board.zones[spot.slug]?.[3];
  const value = valueAt(board, spot, at);
  return rates && value && AGES.map((label, i) => ({ label, count: (value.max * rates[i]) / 100 }));
}
/** 가장 많은 때와 견준 넓이를 그릴 때 쓴다. */
export const mostOf = (board: Board, spot: Spot) => Math.max(1, ...(board.zones[spot.slug]?.[1] ?? []));

const kst = (ms: number) => new Date(ms + 9 * HOUR);
const hourIn = (ms: number) => kst(ms).getUTCHours();
const dayOf = (ms: number) => Math.floor((ms + 9 * HOUR) / (24 * HOUR));

/** "지금", "오후 2시 30분", "내일 오전 9시". 밤 12시는 오늘 밤이라 내일을 붙이지 않는다. */
export function sayAt(board: Board, at: At) {
  if (!at) return '지금';
  const half = at % HOUR ? ' 30분' : '';
  return `${dayOf(at) > dayOf(board.now) && hourIn(at) > 0 ? '내일 ' : ''}${hour(at)}${half}`;
}
/** 시간표 옆의 짧은 시각 */
export const tick = (ms: number) => `${hourIn(ms) % 12 || 12}시`;
/** 안내판의 숫자. 14 */
export const digits = (ms: number) => String(hourIn(ms)).padStart(2, '0');

/** 안내판에 적는 말. until이 있으면 그 시각까지 여유롭다. */
export type Sign = { tone: 'calm' | 'soon' | 'mid' | 'busy' | 'none'; big: string; until?: number; small: string };

export function signOf(board: Board, spot: Spot, at: At): Sign {
  const value = valueAt(board, spot, at);
  const later = board.hours.filter((h) => h > (at || board.now));
  const end = board.hours.at(-1);
  if (board.state) return { tone: 'none', big: board.state === 'waiting' ? '…' : '모름', small: '' };
  if (isShut(board, spot, at)) {
    const door = doorsAt(spot.door, at || board.now);
    if (door.dayOff || !door.hours) return { tone: 'busy', big: '문 닫음', small: '쉬는 날' };
    const [h, m] = door.hours.open.split(':').map(Number);
    const here = kst(at || board.now);
    if (here.getUTCHours() * 60 + here.getUTCMinutes() >= h * 60 + m) return { tone: 'busy', big: '문 닫음', small: '입장이 끝났어요' };
    return { tone: 'busy', big: '문 닫음', small: `${h < 12 ? '오전' : '오후'} ${h > 12 ? h - 12 : h}시${m ? ` ${m}분` : ''}에 열어요` };
  }
  if (!value) return { tone: 'none', big: '모름', small: '값이 안 왔어요' };
  if (value.level !== '여유') {
    const calm = later.find((h) => valueAt(board, spot, h)?.level === '여유' && !isShut(board, spot, h));
    return { tone: value.level === '보통' ? 'mid' : 'busy', big: value.level, small: calm ? `${sayAt(board, calm)}부터 여유` : at ? '이때' : '지금' };
  }
  const turn = later.find((h) => isShut(board, spot, h) || (valueAt(board, spot, h) ?? value).level !== '여유');
  if (!turn) return { tone: 'calm', big: '여유', small: end && end > at ? `${sayAt(board, end)}까지` : '이때' };
  if (isShut(board, spot, turn)) return { tone: 'calm', big: '여유', small: '문 닫을 때까지' };
  const left = Math.round((turn - (at || board.now)) / 60e3);
  return { tone: left <= 60 ? 'soon' : 'calm', big: '여유', until: turn, small: left <= 60 ? `${left === 60 ? '1시간' : `${left}분`} 남음` : '까지 여유' };
}

/** 정정 기사를 쓰는 규칙에 넣을 모양 */
export function crowdOf(board: Board, spot: Spot): Crowd | undefined {
  const now = valueAt(board, spot, 0);
  if (!now) return undefined;
  return { ...now, at: board.now, forecast: board.hours.flatMap((at) => { const v = valueAt(board, spot, at); return v ? [{ at, ...v }] : []; }) };
}

/** 그곳의 정정 기사. 문이 닫혀 있기만 하거나 값이 없으면 없다. */
export function storyOf(board: Board, spot: Spot) {
  const crowd = crowdOf(board, spot);
  return crowd && report(crowd, spot.door);
}

/** 문이 열린 동안 가장 많은 때. 내내 닫혀 있으면 그냥 가장 많은 때다. */
export function peakOf(board: Board, spot: Spot): At {
  const all = [0, ...board.hours].filter((at) => valueAt(board, spot, at));
  const open = all.filter((at) => !isShut(board, spot, at));
  return (open.length ? open : all).reduce((a, b) => (valueAt(board, spot, b)!.max > valueAt(board, spot, a)!.max ? b : a), all[0] ?? 0);
}

/** 처음 펼칠 기사. 담은 곳부터 보아, AI의 말을 바로잡을 만큼 붐비는 첫 곳. 없으면 처음 담은 곳. */
export const leadOf = (board: Board, trip: Visit[]) => {
  const spots = trip.flatMap((v) => spotOf(v.name) ?? []);
  return [...spots, ...spotsOf(board)].find((s) => board.told[s.name] && storyOf(board, s)?.kind === 'fix') ?? spots[0];
};
/** AI가 조용하다던 곳 가운데 예측이 있는 동안 '약간 붐빔'이나 '붐빔'이 되는 곳 */
export function findingOf(board: Board) {
  const stories = Object.keys(board.told).flatMap((name) => storyOf(board, spotOf(name)!) ?? []);
  return { all: stories.length, busy: stories.filter((r) => r.kind === 'fix').length };
}

/** 안내판을 처음 볼 시각. 낮에는 지금, 밤에는 다음 날 오전 9시 30분이다. */
export function firstLook(board: Board): At {
  const h = hourIn(board.now);
  if ((h >= 8 && h < 22) || !board.hours.length) return 0;
  return slotsOf(board).find((at) => at && hourIn(at) === 9 && at % HOUR) ?? board.hours.at(-1)!;
}

const FIRST = ['경복궁', '북촌한옥마을', '서울숲', '연남동', '익선동', '가로수길', '응봉산'];
/** 처음 담아 둘 세 곳. 그 시각에 문을 연 곳만 고른다. */
export function firstTrip(board: Board): Visit[] {
  const runs: number[][] = [];
  for (const at of board.hours) if (hourIn(at) >= 8 && hourIn(at) <= 22) {
    if (runs.at(-1)?.at(-1) === at - HOUR) runs.at(-1)!.push(at);
    else runs.push([at]);
  }
  const times = firstTimes(runs.find((r) => r.length >= 3) ?? board.hours.slice(-3), 10, 3);
  const left = FIRST.map((n) => spotOf(n)!);
  return times.flatMap((at) => {
    const i = left.findIndex((s) => valueAt(board, s, at) && !isShut(board, s, at));
    return i < 0 ? [] : [{ name: left.splice(i, 1)[0].name, at }];
  });
}

export const inOrder = (trip: Visit[]) => [...trip].sort((a, b) => (a.at || 0) - (b.at || 0));

/** 닫힌 곳, 붐빔, 약간 붐빔, 보통의 차례로 센다. 앞의 수가 적을수록 낫다. */
const costOf = (board: Board, names: string[], times: At[]) => {
  const cost = [0, 0, 0, 0];
  names.forEach((n, i) => {
    const spot = spotOf(n)!;
    const rank = levelRank(valueAt(board, spot, times[i])?.level ?? '여유');
    if (isShut(board, spot, times[i])) cost[0]++;
    else if (rank) cost[4 - rank]++;
  });
  return cost;
};
const orders = (names: string[]): string[][] => (names.length < 2 ? [names] : names.flatMap((n, i) => orders(names.filter((_, j) => j !== i)).map((o) => [n, ...o])));
const diff = (a: number[], b: number[]) => { const i = a.findIndex((n, k) => n !== b[k]); return i < 0 ? 0 : a[i] - b[i]; };

/** 시각은 두고 장소만 바꿔 더 나아지는 순서. 없으면 undefined */
export function calmerOrder(board: Board, trip: Visit[]) {
  const now = inOrder(trip);
  const [names, times] = [now.map((v) => v.name), now.map((v) => v.at)];
  const was = costOf(board, names, times);
  const best = orders(names).map((o) => ({ o, cost: costOf(board, o, times) })).reduce((a, b) => (diff(b.cost, a.cost) < 0 ? b : a), { o: names, cost: was });
  const k = best.cost.findIndex((n, i) => n !== was[i]);
  if (k < 0) return undefined;
  return { trip: trip.map((v) => ({ ...v, at: times[best.o.indexOf(v.name)] })), level: ['문 닫음', '붐빔', '약간 붐빔', '보통'][k], from: was[k], to: best.cost[k] };
}

/** 한 곳의 시각을 바꾼다. 그 시각에 가던 곳이 있으면 둘이 맞바꾼다. */
export function moveVisit(trip: Visit[], name: string, at: At) {
  const mine = trip.find((v) => v.name === name);
  const other = trip.find((v) => v.name !== name && v.at === at);
  return { swapped: mine && other && { name: other.name, at: mine.at }, trip: trip.map((v) => (v.name === name ? { ...v, at } : v === other && mine ? { ...v, at: mine.at } : v)) };
}

/** 주소에 담는 순서. 지금 가는 곳은 자료를 모은 시각으로 적는다. */
export const tripQuery = (board: Board, trip: Visit[]) => {
  const v = inOrder(trip);
  return `p=${v.map((x) => encodeURIComponent(x.name)).join(',')}&t=${v.map((x) => x.at || Math.floor(board.now / HALF) * HALF).join(',')}`;
};

/** 받은 주소의 순서. 이틀이 넘게 지났거나 모르는 곳이면 읽지 않는다. */
export function readTrip(p: unknown, t: unknown, now: number): Visit[] | undefined {
  if (typeof p !== 'string' || typeof t !== 'string') return undefined;
  const names = p.split(',');
  const times = t.split(',').map(Number);
  const ok = names.length <= 3 && names.length === times.length && new Set(names).size === names.length && new Set(times).size === times.length
    && names.every((n) => spotOf(n)) && times.every((x) => Number.isInteger(x) && x % HALF === 0 && Math.abs(x - now) < 48 * HOUR);
  return ok ? names.map((name, i) => ({ name, at: times[i] })) : undefined;
}

/** 지금 고를 수 있는 시각으로 맞춘다. 지난 시각은 지금, 예측보다 먼 시각은 마지막 예측이다. 겹치면 다음 빈 시각으로 민다. */
export function fitTrip(board: Board, trip: Visit[]): Visit[] {
  const slots = slotsOf(board);
  const used = new Set<At>();
  return trip.map((v) => {
    const near = !v.at || v.at <= board.now ? 0 : slots.includes(v.at) ? v.at : v.at < (slots[1] ?? 0) ? slots[1] : slots.at(-1)!;
    const at = !used.has(near) ? near : slots.find((s) => s > near && !used.has(s)) ?? [...slots].reverse().find((s) => !used.has(s)) ?? near;
    used.add(at);
    return { ...v, at };
  });
}

/** AI의 말이 있는 곳을 먼저, 역은 나중에 */
export const spotsOf = (board: Board) => [...SPOTS].sort((a, b) => Number(b.name in board.told) - Number(a.name in board.told));
