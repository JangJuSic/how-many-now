import { crowdAt, levelRank, type Crowd, type Level, type Range } from './crowd.ts';
import { flat } from './search.ts';
import type { Place } from './places.ts';

type Dot = { slug: string; crowd: Crowd };
type Value = Range & { level: Level };

/** "약간 붐빔"부터 붐빈다고 센다. */
export const isBusy = (level: Level) => levelRank(level) >= 2;

export type Moment = { at: number | null; busy: number; total: number };

/** 시각마다 붐비는 곳이 몇 곳인지 센다. at이 null이면 지금이다. */
export const busyByHour = (dots: Dot[], steps: (number | null)[]): Moment[] =>
  steps.map((at) => {
    const values = dots.map((d) => crowdAt(d.crowd, at)).filter((v): v is Value => !!v);
    return { at, busy: values.filter((v) => isBusy(v.level)).length, total: values.length };
  });

/**
 * AI 답에 이 장소가 나왔는지 넉넉하게 본다. "명동거리"처럼 조금 다르게 쓴 이름도 나온 것으로 친다.
 * "AI가 말하지 않았다"고 잘못 알리지 않기 위해서다.
 */
export function mentioned(place: Place, names: string[]) {
  const words = [place.name.replace(/\(.*?\)/g, ''), ...place.aliases, ...place.inside]
    .flatMap((n) => n.split(/[·,]/))
    .map((n) => flat(n.replace(/관광특구|거리|일대|역$/g, '')))
    .filter((w) => w.length > 1);
  return names.map(flat).some((n) => words.some((w) => n.includes(w) || (n.length > 1 && w.includes(n))));
}

/** 사람이 가장 많은 5곳 안에 드는데 AI 답에는 없는 곳 */
export function missedByAi<T extends Dot>(dots: T[], unnamed: Set<string>, at: number | null) {
  const top = dots
    .map((dot) => ({ dot, value: crowdAt(dot.crowd, at) }))
    .filter((d): d is { dot: T; value: Value } => !!d.value)
    .sort((a, b) => b.value.max - a.value.max)
    .slice(0, 5);
  const i = top.findIndex((d) => unnamed.has(d.dot.slug));
  return i < 0 ? undefined : { ...top[i], rank: i + 1 };
}
