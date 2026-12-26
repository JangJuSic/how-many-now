import 'server-only';
import { ASKED, askedText, questionUrl, weekName, withTime } from './answers.ts';
import { airOf, type Air } from './air.ts';
import { bestOrder, compare, countLevels, doorsIn, firstTimes, hoursOf, levelsIn, nearestThree, valuesOf, type Crowds, type Stop } from './flow.ts';
import { PLACES, type Place } from './places.ts';
import { getAnswers, getSaid } from './said.ts';
import { exactMatch, partOf, placeBySlug, shortName, slugOf } from './search.ts';
import { getLive, getMap } from './seoul.ts';

export type Answer = { id: string; ai: string; asked: string; week: string; url: string; /** 답에 나온 순서대로 */ stops: Stop[]; /** 같은 답에 나온 다른 곳 */ rest: Stop[] };

/** 하루에 다닐 만한 거리(직선, km). 세 곳이 이보다 멀리 떨어진 답은 쓰지 않는다. */
const MOST_KM = 12;
/** 처음 보여줄 때 첫 장소에 가는 시각 */
const START = 14;

/** 띠 위에 쓰는 짧은 이름 */
const label = (place: Place) => shortName(place).split('·')[0].replace(/ ?관광특구$/, '');
export const stopOf = (place: Place, spot?: string): Stop => ({ slug: slugOf(place), name: spot ?? label(place), lat: place.lat, lng: place.lng, key: spot ?? slugOf(place) });

/** 주소에 적힌 이름으로 장소를 찾는다. */
export function stopByKey(key: string): Stop | undefined {
  const place = placeBySlug(key);
  if (place) return stopOf(place);
  const match = exactMatch(key);
  return match && stopOf(match.place, match.from ?? partOf(match.place, key));
}

export const getCrowds = async (): Promise<Crowds> => Object.fromEntries((await getMap()).map((s) => [s.slug, s.crowd]));

/** 처음 보여줄 곳들의 먼지. 늦으면 기다리지 않고 화면이 열린 뒤 받는다. */
export async function getAir(stops: Pick<Stop, 'slug'>[]): Promise<Record<string, Air>> {
  const found: Record<string, Air> = {};
  const all = Promise.all(stops.map(async (s) => {
    const result = await getLive(placeBySlug(s.slug)!);
    if (result.ok) found[s.slug] = airOf(result);
  }));
  await Promise.race([all, new Promise((done) => setTimeout(done, 2000))]);
  return { ...found };
}

export const allStops = (crowds: Crowds) => PLACES.filter((p) => p.fun && crowds[slugOf(p)]).map((p) => stopOf(p)).sort((a, b) => a.name.localeCompare(b.name, 'ko'));

/** AI들의 이번 주 답에서 서울시가 사람 수를 재는 곳을 나온 순서대로 읽고, 서로 가까운 세 곳을 고른다. */
export async function getOuting() {
  const [weeks, found, crowds] = await Promise.all([getAnswers(), getSaid(), getCrowds()]);
  const hours = hoursOf(Object.values(crowds));
  const times = firstTimes(hours, START, 3);
  const all = weeks
    .flatMap((w) => w.answers.map((a) => ({ a, w })))
    .flatMap(({ a, w }) => {
      const named = new Map<string, Stop>();
      for (const e of a.entities) {
        const match = exactMatch(e.name);
        if (match?.place.fun && crowds[slugOf(match.place)] && !named.has(match.place.name)) named.set(match.place.name, stopOf(match.place, match.from ?? partOf(match.place, e.name)));
      }
      const stops = nearestThree([...named.values()], MOST_KM);
      if (!stops) return [];
      const before = countLevels(valuesOf(stops, crowds, stops.map((_, i) => i), times));
      const best = bestOrder(stops, crowds, times);
      return [{
        id: `${w.slug} ${a.ai}`, ai: a.ai, asked: askedText(w.slug), week: weekName(w.week), url: questionUrl(w.slug),
        stops, rest: [...named.values()].filter((s) => !stops.includes(s)),
        first: ASKED.findIndex((q) => q.slug === w.slug), gain: levelsIn(best.counts).map((n, i) => n - before[i]), shut: doorsIn(best.counts),
      }];
    })
    // 어떤 순서로도 문 닫은 때에 걸리는 답은 뒤로 보낸다.
    // 순서를 바꾸면 붐비는 곳이 많이 줄어드는 답이 먼저고, 똑같이 줄면 질문 목록에서 앞에 있는 답이 먼저다.
    .sort((x, y) => compare(x.shut, y.shut) || compare(x.gain, y.gain) || x.first - y.first);
  const answers: Answer[] = all.map(({ first: _f, gain: _g, shut: _s, ...answer }) => answer);
  return { answers, crowds, hours, times, said: found && { answers: found.answers, all: found.said.length, timed: withTime(found.said), asked: [...new Set(found.said.map((s) => s.asked))] } };
}
