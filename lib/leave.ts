import { isShut, valueAt, type At, type Board } from './board.ts';
import { levelRank, type Level, type Range } from './crowd.ts';
import type { Spot } from './spots.ts';

const HOUR = 3600e3;
/** 고를 수 있는 가는 시간(분) */
export const RIDES = [30, 60, 90, 120] as const;
export type Ride = (typeof RIDES)[number];

/** 나서는 때와 도착하는 때. leave가 0이면 지금 나선다. */
export type Leg = { leave: At; arrive: number; shut: boolean; value?: Range & { level: Level } };

/** 도착할 때의 값. 첫 예측보다 이르면 지금 값을 쓴다. */
const valueOn = (board: Board, spot: Spot, arrive: number) => valueAt(board, spot, arrive < (board.hours[0] ?? Infinity) ? 0 : arrive);

/** 지금 나설 때, 그리고 정시마다 도착하려면 나설 때. 문 닫은 때 도착하는 줄은 지금 것만 남긴다. */
export function legsOf(board: Board, spot: Spot, ride: Ride): Leg[] {
  const leg = (leave: At, arrive: number): Leg => ({ leave, arrive, shut: isShut(board, spot, arrive), value: valueOn(board, spot, arrive) });
  const later = board.hours.filter((h) => h - ride * 60e3 > board.now).map((h) => leg(h - ride * 60e3, h)).filter((l) => !l.shut && l.value);
  return [leg(0, board.now + ride * 60e3), ...later];
}

export type Advice = { leg: Leg; kind: /** 이때까지는 */ 'until' | /** 이때부터 */ 'from' | /** 언제든 */ 'any' | /** 여유로운 때가 없음 */ 'least' };

/** 만날 만한 시각. 새벽에 도착하라고 하지 않는다. */
const daytime = (ms: number) => { const h = new Date(ms + 9 * HOUR).getUTCHours(); return h >= 8; };

/** 언제 나서면 여유로울 때 도착하는지. 처음부터 여유로우면 그때가 끝나기 전 마지막 시각을, 아니면 처음 여유로워지는 시각을 말한다. */
export function adviceOf(legs: Leg[]): Advice | undefined {
  const open = legs.filter((l) => !l.shut && l.value);
  const day = open.filter((l) => daytime(l.arrive));
  const calm = (l?: Leg) => l?.value?.level === '여유';
  // 표에 여유로운 줄이 있는데 없다고 말하지 않게, 낮에 없으면 새벽까지 본다.
  const list = day.some(calm) || (day.length && !open.some(calm)) ? day : open;
  if (!list.length) return undefined;
  const from = list.findIndex(calm);
  if (from < 0) {
    const cost = (l: Leg) => levelRank(l.value!.level) * 1e9 + l.value!.max;
    return { kind: 'least', leg: list.reduce((a, b) => (cost(b) < cost(a) ? b : a)) };
  }
  const end = list.findIndex((l, i) => i > from && !calm(l));
  if (end >= 0 && !from) return { kind: 'until', leg: list[end - 1] };
  return { kind: from ? 'from' : 'any', leg: list[from] };
}
