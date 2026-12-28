import { BODY, SEAT_AT, SEATS } from './cover.ts';
import { crowdAt, type Crowd } from './crowd.ts';
import { doorsAt } from './doors.ts';
import { josa } from './paper.ts';
import { stepsOf } from './stage.ts';

/** 만날 만한 시각. 아침 8시부터 밤 9시까지만 견준다. */
const FROM = 8;
const TO = 21;
/** 사람 수가 이만큼은 달라야 찾는 시간도 견줄 만하다. */
const APART = 1.5;

export type Pair = { /** 가장 사람이 많은 때 */ busy: number | null; /** 가장 사람이 적은 때 */ calm: number | null };

/** 일행을 찾아볼 두 시각. 문 닫은 때는 빼고, 사람 수가 비슷하면 견주지 않는다. */
export function pairOf(crowd: Crowd, door: string): Pair | undefined {
  const open = stepsOf(crowd).filter((at) => {
    const ms = at ?? crowd.at;
    const h = new Date(ms + 9 * 3600e3).getUTCHours();
    return h >= FROM && h <= TO && doorsAt(door, ms).state !== 'closed';
  });
  if (open.length < 2) return undefined;
  const most = (at: number | null) => crowdAt(crowd, at)!.max;
  const busy = open.reduce((a, b) => (most(b) > most(a) ? b : a));
  const calm = open.reduce((a, b) => (most(b) < most(a) ? b : a));
  return most(busy) >= most(calm) * APART ? { busy, calm } : undefined;
}

export type Wear = { hat: boolean; scarf: boolean };
export type Person = Wear & { seat: number };
export type Crowded = { people: Person[]; /** 일행이 선 자리 */ friend: number };

/** 앞에 선 사람이 얼굴과 목도리를 가리는지 */
const hides = (front: number, back: number) => {
  const dy = SEAT_AT[front].y - SEAT_AT[back].y;
  return dy > 0 && dy < BODY.h * 0.55 && Math.abs(SEAT_AT[front].x - SEAT_AT[back].x) < BODY.w * 0.8;
};

/**
 * 그 시각의 사람 수만큼 세우고, 그 가운데 한 명을 일행으로 정한다.
 * 모자와 목도리를 둘 다 한 사람은 일행뿐이다. 하나만 한 사람이 섞여 있어 한눈에 찾을 수 없다.
 * 일행의 얼굴은 늘 보이는 자리에 둔다. 못 찾는 까닭이 가려서가 아니라 사람이 많아서여야 한다.
 */
export function hideFriend(count: number, random: () => number = Math.random): Crowded {
  const order = SEAT_AT.map((_, i) => ({ i, r: random() })).sort((a, b) => a.r - b.r).map((s) => s.i);
  const seats = order.slice(0, Math.max(1, Math.min(SEATS, count)));
  const inside = (i: number) => SEAT_AT[i].x > 8 && SEAT_AT[i].x < 92 && SEAT_AT[i].y > BODY.h + 1;
  const seen = (i: number) => !seats.some((s) => s !== i && hides(s, i));
  const friend = seats.find((i) => inside(i) && seen(i)) ?? seats.reduce((a, b) => (SEAT_AT[b].y > SEAT_AT[a].y ? b : a));
  const people = seats.map((seat, n) => (seat === friend ? { seat, hat: true, scarf: true } : { seat, hat: n % 9 < 4, scarf: n % 9 > 4 }));
  return { people, friend };
}

/** 누른 곳(그림 너비의 %)이 일행인지. 손가락으로 누르기 쉽게 몸보다 조금 넓게 본다. */
export function touches(friend: number, x: number, y: number) {
  const at = SEAT_AT[friend];
  return Math.abs(x - at.x) <= BODY.w / 2 + 2.5 && y <= at.y + 1.5 && y >= at.y - BODY.h - 1.5;
}

export const mean = (times: number[]) => times.reduce((a, b) => a + b, 0) / times.length;
/** 7234 → 7.2초 */
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}초`;

/** 오전 9시 → 오전 9시에는, 지금 → 지금은 */
export const then = (when: string) => (when === '지금' ? '지금은' : `${when}에는`);

/** 두 시각을 견준 한 줄. 차이가 작거나 거꾸로 나와도 나온 대로 말한다. */
export function verdict(busy: number, calm: number, calmHour: string) {
  if (calm > busy * 1.1) return `이번에는 ${josa(calmHour, '이', '가')} 더 오래 걸렸어요`;
  if (busy < calm * 1.1) return '이번에는 둘이 비슷했어요';
  return `${then(calmHour)} ${(busy / calm).toFixed(1)}배 빨리 찾았어요`;
}
