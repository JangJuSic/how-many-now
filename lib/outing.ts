import 'server-only';
import { askedText, questionUrl, weekName, withTime } from './answers.ts';
import { bestOrder, compare, countLevels, firstTimes, hoursOf, nearestThree, valuesOf, type Crowds, type Stop } from './flow.ts';
import { PLACES, type Place } from './places.ts';
import { getAnswers, getSaid } from './said.ts';
import { exactMatch, placeBySlug, shortName, slugOf } from './search.ts';
import { getMap } from './seoul.ts';
import { askedBy, askedFirst, WHO, type Who } from './who.ts';

export type Answer = { id: string; ai: string; asked: string; week: string; url: string; /** 답에 나온 순서대로 */ stops: Stop[]; /** 같은 답에 나온 다른 곳 */ rest: Stop[] };

/** 하루에 다닐 만한 거리(직선, km). 세 곳이 이보다 멀리 떨어진 답은 쓰지 않는다. */
const MOST_KM = 12;

/** 띠 위에 쓰는 짧은 이름 */
const label = (place: Place) => shortName(place).split('·')[0].replace(/ ?관광특구$/, '');
export const stopOf = (place: Place, spot?: string): Stop => ({ slug: slugOf(place), name: spot ?? label(place), lat: place.lat, lng: place.lng, key: spot ?? slugOf(place) });

/** 주소에 적힌 이름으로 장소를 찾는다. */
export function stopByKey(key: string): Stop | undefined {
  const place = placeBySlug(key);
  if (place) return stopOf(place);
  const match = exactMatch(key);
  return match && stopOf(match.place, match.from);
}

export const getCrowds = async (): Promise<Crowds> => Object.fromEntries((await getMap()).map((s) => [s.slug, s.crowd]));

export const allStops = (crowds: Crowds) => PLACES.filter((p) => p.fun && crowds[slugOf(p)]).map((p) => stopOf(p)).sort((a, b) => a.name.localeCompare(b.name, 'ko'));

/** AI들의 이번 주 답에서 서울시가 사람 수를 재는 곳을 나온 순서대로 읽고, 서로 가까운 세 곳을 고른다. */
export async function getOuting(who: Who) {
  const [weeks, found, crowds] = await Promise.all([getAnswers(), getSaid(), getCrowds()]);
  const hours = hoursOf(Object.values(crowds));
  const times = firstTimes(hours, WHO[who].start, 3);
  const all = weeks
    .filter((w) => askedBy(who, w.slug))
    .flatMap((w) => w.answers.map((a) => ({ a, w })))
    .flatMap(({ a, w }) => {
      const named = new Map<string, Stop>();
      for (const e of a.entities) {
        const match = exactMatch(e.name);
        if (match?.place.fun && crowds[slugOf(match.place)] && !named.has(match.place.name)) named.set(match.place.name, stopOf(match.place, match.from));
      }
      const stops = nearestThree([...named.values()], MOST_KM);
      if (!stops) return [];
      const before = countLevels(valuesOf(stops, crowds, stops.map((_, i) => i), times));
      return [{
        id: `${w.slug} ${a.ai}`, ai: a.ai, asked: askedText(w.slug), week: weekName(w.week), url: questionUrl(w.slug),
        stops, rest: [...named.values()].filter((s) => !stops.includes(s)),
        first: askedFirst(who, w.slug), gain: bestOrder(stops, crowds, times).counts.map((n, i) => n - before[i]),
      }];
    })
    // 순서를 바꾸면 붐비는 곳이 많이 줄어드는 답이 먼저고, 똑같이 줄면 고른 외출에 꼭 맞는 질문의 답이 먼저다.
    .sort((x, y) => compare(x.gain, y.gain) || x.first - y.first);
  const answers: Answer[] = all.map(({ first: _f, gain: _g, ...answer }) => answer);
  return { answers, crowds, hours, times, said: found && { answers: found.answers, all: found.said.length, timed: withTime(found.said) } };
}
