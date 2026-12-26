import { crowdAt, type Crowd, type Level } from './crowd.ts';
import { stepsOf } from './stage.ts';

/** 정사각형 그림의 자리. 한 줄에 15명씩 15줄 */
const SIDE = 15;
export const SEATS = SIDE * SIDE;
const UNITS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000];

/** 같은 자리를 늘 똑같이 만들기 위한 난수 */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export type Seat = { x: number; y: number };
/** 자리마다 발이 닿는 곳(%). 줄을 맞춰 세우지 않고 조금씩 흩는다. */
export const SEAT_AT: Seat[] = Array.from({ length: SEATS }, (_, i) => ({
  x: ((i % SIDE) + 0.5 + (noise(i) - 0.5) * 0.7) * (100 / SIDE),
  y: 6 + (Math.floor(i / SIDE) + 0.5 + (noise(i + 500) - 0.5) * 0.6) * (98 / SIDE),
}));

/** 사람 그림의 너비와 키(%) */
export const BODY = { w: 8.4, h: 12.4 };

/** 그림에 크게 세울 말. AI 문장에서 조용하다고 한 어절부터 그대로 가져오고, 길면 어절 사이에서 끊는다. */
export function phraseIn(text: string, word: string, limit = 17) {
  const words = text.split(/\s+/);
  const from = Math.max(0, words.findIndex((w) => w.includes(word.split(' ')[0])));
  const taken: string[] = [];
  for (const w of words.slice(from)) {
    if (taken.length && taken.join('').length + w.length > limit) return { words: taken, cut: true };
    taken.push(w);
    if (/[.!?]$/.test(w)) break;
  }
  return { words: taken, cut: false };
}

const widthOf = (line: string) => [...line].reduce((sum, c) => sum + (/[가-힣]/.test(c) ? 0.94 : c === ' ' ? 0.26 : /[.,…'’“”]/.test(c) ? 0.32 : 0.62), 0);

export type Sign = { lines: string[]; /** 글자 크기(그림 너비의 %) */ size: number; /** 글이 차지하는 너비와 높이(%) */ w: number; h: number };
export const LEADING = 1.14;

/** 너비 80%, 높이 48% 안에 글자가 가장 크게 들어가도록 줄을 나눈다. */
export function signFor({ words, cut }: { words: string[]; cut: boolean }): Sign {
  const all = cut ? [...words.slice(0, -1), `${words.at(-1)}…`] : words;
  let best: Sign | undefined;
  for (let ways = 0; ways < 2 ** (all.length - 1); ways++) {
    const lines = [all[0]];
    for (let i = 1; i < all.length; i++) {
      if (ways & (1 << (i - 1))) lines.push(all[i]);
      else lines[lines.length - 1] += ` ${all[i]}`;
    }
    const wide = Math.max(...lines.map(widthOf));
    const size = Math.min(80 / wide, 48 / (lines.length * LEADING), 21);
    if (!best || size > best.size) best = { lines, size, w: wide * size, h: lines.length * LEADING * size };
  }
  return best!;
}

/** 자리마다, 그곳에 선 사람이 글자를 가리는지 */
export const overText = (sign: Sign) =>
  SEAT_AT.map(({ x, y }) => Math.abs(x - 50) < sign.w / 2 + BODY.w / 2 && y > 50 - sign.h / 2 && y - BODY.h < 50 + sign.h / 2);

/** 사람 그림 하나가 몇 명인지. 가장 붐빌 때도 다 서고, 여유로울 때는 글자 밖에 다 서도록 정한다. */
export function unitOf(crowd: Crowd, over: boolean[]) {
  const all = stepsOf(crowd).map((at) => crowdAt(crowd, at)!);
  const outside = over.filter((o) => !o).length;
  const fits = (u: number) => all.every((c) => (c.min || c.max) / u <= (c.level === '여유' ? outside : SEATS));
  return UNITS.find(fits) ?? 20_000;
}

/** 단계마다 글자 위 자리 가운데 얼마를 채우는지 */
const COVER: Record<Level, number> = { 여유: 0, 보통: 0.4, '약간 붐빔': 0.8, 붐빔: 1 };

const edgeFirst = (i: number) => Math.max(Math.abs(SEAT_AT[i].x - 50), Math.abs(SEAT_AT[i].y - 50)) + noise(i + 900) * 8;

/** 사람들이 설 자리. 사람 수는 늘 자료 그대로이고, 붐비는 단계가 높을수록 글자 위에 먼저 선다. */
export function seatsFor(level: Level, count: number, over: boolean[]) {
  const ids = SEAT_AT.map((_, i) => i);
  const inside = ids.filter((i) => over[i]).sort((a, b) => noise(a + 300) - noise(b + 300));
  const outside = ids.filter((i) => !over[i]).sort((a, b) => edgeFirst(b) - edgeFirst(a));
  const first = Math.min(count, Math.round(inside.length * COVER[level]));
  return new Set([...inside.slice(0, first), ...outside, ...inside.slice(first)].slice(0, count));
}

/** 사람마다 선 자리. 그림에 없으면 -1 */
export type Standing = number[];
export const NOBODY: Standing = Array.from({ length: SEATS }, () => -1);

/** 자리를 비울 사람을 가장 가까운 새 자리로 옮긴다. 남는 사람은 나가고, 모자라면 새로 들어온다. */
export function stepAside(now: Standing, seats: Set<number>): Standing {
  const next = [...now];
  const open = new Set(seats);
  const leaving: number[] = [];
  now.forEach((seat, who) => {
    if (seat < 0) return;
    if (!open.delete(seat)) leaving.push(who);
  });
  for (const who of leaving) {
    const from = SEAT_AT[now[who]];
    let near = -1;
    let least = Infinity;
    for (const seat of open) {
      const d = Math.hypot(SEAT_AT[seat].x - from.x, SEAT_AT[seat].y - from.y);
      if (d < least) [near, least] = [seat, d];
    }
    next[who] = near;
    open.delete(near);
  }
  const away = next.flatMap((seat, who) => (seat < 0 && !leaving.includes(who) ? [who] : []));
  for (const seat of open) next[away.pop()!] = seat;
  return next;
}

/** 오른쪽으로 쏟아졌을 때 사람마다 쌓이는 자리. 오른쪽 아래로 갈수록 높이 쌓이고, 글자는 가리지 않는다. */
export function pileFor(sign: Sign): Seat[] {
  return Array.from({ length: SEATS }, (_, who) => {
    // 오른쪽에 더 많이 몰린다.
    const x = 22 + 78 * noise(who + 1300) ** 0.6;
    const under = Math.abs(x - 50) < sign.w / 2 + BODY.w / 2 ? 50 + sign.h / 2 + BODY.h : 0;
    const top = Math.max(118 - 0.42 * x, under);
    return { x, y: top + Math.max(0, 106 - top) * noise(who + 1700) };
  });
}
