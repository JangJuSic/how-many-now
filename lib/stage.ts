import type { Place } from './places.ts';
import { nearbyFun, shortName, slugOf } from './search.ts';
import { doorsAt, goodToGo } from './doors.ts';
import { crowdAt, hour, levelRank, type Crowd, type Level, type Range } from './crowd.ts';

export const COLS = 13;
export const ROWS = 11;
const SLOTS = COLS * ROWS;
const UNITS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

/** 이 장소에서 가장 붐빌 때도 무대에 다 서도록, 사람 그림 하나가 몇 명인지 정한다. */
export function unitFor(crowd: Crowd) {
  const most = Math.max(crowd.min, ...crowd.forecast.map((f) => f.min));
  return UNITS.find((u) => most / u <= SLOTS * 0.92) ?? 10_000;
}

export const figures = (range: Range, unit: number) => Math.min(SLOTS, Math.round((range.min || range.max) / unit));

/** 같은 자리표를 늘 똑같이 만들기 위한 난수 */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export type Slot = { x: number; y: number };
/** 무대의 자리(%). 줄을 맞춰 세우지 않고 조금씩 흩는다. */
export const SLOTS_AT: Slot[] = Array.from({ length: SLOTS }, (_, i) => ({
  x: ((i % COLS) + 0.5 + (noise(i) - 0.5) * 0.7) * (100 / COLS),
  y: 5 + (Math.floor(i / COLS) + 0.5 + (noise(i + 500) - 0.5) * 0.6) * (92 / ROWS),
}));

// 글은 무대 가운데에 있다. 0이면 글 한가운데, 1보다 크면 글 바깥이다.
const fromText = (s: Slot) => Math.max(Math.abs(s.x - 50) / 46, Math.abs(s.y - 50) / 30);
const outward = SLOTS_AT.map((s, i) => ({ i, d: fromText(s) + noise(i + 900) * 0.25 }));
const EDGE_FIRST = [...outward].sort((a, b) => b.d - a.d).map((s) => s.i);
const TEXT_FIRST = [...outward].sort((a, b) => a.d - b.d).map((s) => s.i);

/** 여유로울 때는 글 둘레에, 붐빌 때는 글 위에 선다. 사람 수는 늘 자료 그대로다. */
export const standing = (level: Level, count: number) => new Set((levelRank(level) >= 2 ? TEXT_FIRST : EDGE_FIRST).slice(0, count));

/** 지금과 예측 시각 */
export const stepsOf = (crowd: Crowd): (number | null)[] => [null, ...crowd.forecast.map((f) => f.at)];

/** 서울시가 "여유"라고 했고 문도 열려 있는 때 */
export const calmAt = (crowd: Crowd, at: number | null, name: string) => crowdAt(crowd, at)?.level === '여유' && goodToGo(name, at ?? crowd.at);

/** i번째 다음(없으면 처음부터)에서 가장 가까운 여유로운 때 */
export function nextCalm(crowd: Crowd, i: number, name: string) {
  const steps = stepsOf(crowd);
  const after = steps.findIndex((at, n) => n > i && calmAt(crowd, at, name));
  return after >= 0 ? after : steps.findIndex((at) => calmAt(crowd, at, name));
}

/** AI의 "여유롭다"는 말이 언제 맞는지. 지금, 바뀌는 때, 센 시간의 차례다. '여유' 단계이고 문이 열린 시간만 맞는 때로 센다. */
export function whenTrue(crowd: Crowd, name: string): string[] {
  const now = calmAt(crowd, null, name);
  const later = crowd.forecast.map((f) => ({ at: f.at, calm: calmAt(crowd, f.at, name) }));
  const count = later.filter((f) => f.calm).length;
  const turn = later.find((f) => f.calm !== now)?.at;
  const doors = doorsAt(name, crowd.at).state;
  const first = now ? '지금은 맞는 말이에요.' : crowd.level !== '여유' ? '지금은 아니에요.' : doors === 'closed' ? '지금은 들어갈 수 없어요.' : '지금 여는지는 확인하지 못했어요.';
  if (!later.length) return [first];
  const day = (at: number) => Math.floor((at + 9 * 3600e3) / 86400e3);
  const from = turn && `${day(turn) > day(crowd.at) ? '내일 ' : ''}${hour(turn)}부터`;
  const next = !turn
    ? (now ? `${later.length}시간 뒤에도 맞아요.` : `${later.length}시간 안에는 맞는 때가 없어요.`)
    : !now ? `${from} 맞아요.` : crowdAt(crowd, turn)!.level === '여유' ? `${from}는 문 여는지 보세요.` : `${from}는 아니에요.`;
  return [first, next, `${later.length}시간 중 ${doors === 'free' ? '여유로운' : '열려 있고 여유로운'} 때는 ${count}시간 (서울시 예측)`];
}

/** 문장에서 조용하다고 말한 어절. 무대 가운데에 크게 세운다. */
export const claimIn = (text: string, word: string) =>
  (text.split(/\s+/).find((w) => w.includes(word)) ?? word).replace(/^[^가-힣]+|[^가-힣]+$/g, '');

export type Near = { slug: string; name: string; km: number };
/** 걸어서나 한두 정거장에 갈 만한 놀 곳, 가까운 순서 */
export const nearOf = (place: Place, crowds: Record<string, Crowd>): Near[] =>
  nearbyFun(place, 20).filter((n) => n.km <= 4 && crowds[slugOf(n.place)]).map((n) => ({ slug: slugOf(n.place), name: shortName(n.place), km: n.km }));

/** 같은 시각에 단계도 낮고 사람 수도 더 적은 가까운 곳 하나. 여유로운 곳을 먼저, 없으면 보통인 곳을 고른다. */
export function calmerNear(near: Near[], crowds: Record<string, Crowd>, at: number | null, here: Range & { level: Level }) {
  const found = near
    .flatMap((n) => {
      const value = crowds[n.slug] && crowdAt(crowds[n.slug], at);
      return value && goodToGo(n.name, at ?? crowds[n.slug].at) && levelRank(value.level) < Math.min(2, levelRank(here.level)) && value.max < here.max ? [{ ...n, value }] : [];
    })
    .sort((a, b) => levelRank(a.value.level) - levelRank(b.value.level) || a.km - b.km);
  return found.at(0);
}
