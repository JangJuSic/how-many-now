import 'server-only';
import { airOf, type Air } from './air.ts';
import type { Crowds, Stop } from './flow.ts';
import { PLACES, type Place } from './places.ts';
import { exactMatch, partOf, placeBySlug, shortName, slugOf } from './search.ts';
import { getLive, getMap } from './seoul.ts';

export type Answer = { id: string; ai: string; asked: string; week: string; url: string; /** 답에 나온 순서대로 */ stops: Stop[]; /** 같은 답에 나온 다른 곳 */ rest: Stop[] };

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
