import { PLACES, type Place } from './places.ts';

export const flat = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export const slugOf = (place: Place) =>
  place.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export const hrefOf = (place: Place, from?: string) =>
  `/place/${encodeURIComponent(slugOf(place))}${from ? `?from=${encodeURIComponent(from)}` : ''}`;

export const placeBySlug = (slug: string) => PLACES.find((p) => slugOf(p) === slug);

/** 화면에 쓰는 짧은 이름 */
export const shortName = (place: Place) =>
  place.name === '서울숲공원' ? '서울숲' : place.name.replace(/\(.*?\)/g, '');

/** "창덕궁·종묘"처럼 두 곳을 묶은 구역에서 뒤엣것을 말했으면 그 이름. 여는 시간이 서로 다르다. */
export const partOf = (place: Place, said: string) =>
  place.name.split('·').slice(1).find((part) => flat(part) === flat(said.replace(/\s*\([^)]*\)/g, '')));

export type Match = { place: Place; /** 구역 안의 한 곳을 찾았을 때 그 이름 */ from?: string };

/** 이름이 정확히 같은 곳. 비슷한 이름을 같은 곳으로 넘겨짚지 않는다. */
export function exactMatch(query: string): Match | undefined {
  const q = flat(query);
  if (!q) return undefined;
  const place =
    PLACES.find((p) => flat(p.name) === q) ?? PLACES.find((p) => p.aliases.some((a) => flat(a) === q));
  if (place) return { place };
  for (const p of PLACES) {
    const from = p.inside.find((a) => flat(a) === q);
    if (from) return { place: p, from };
  }
  // "코엑스 (쇼핑몰)"처럼 괄호로 설명을 붙인 이름은 괄호를 빼고 한 번 더 찾는다.
  const bare = query.replace(/\s*\([^)]*\)/g, '').trim();
  return bare && bare !== query.trim() ? exactMatch(bare) : undefined;
}

export function partialMatches(query: string): Match[] {
  const q = flat(query);
  if (!q) return [];
  const found: Match[] = [];
  for (const place of PLACES) {
    if ([place.name, ...place.aliases].some((n) => flat(n).includes(q))) found.push({ place });
    else {
      const from = place.inside.find((n) => flat(n).includes(q));
      if (from) found.push({ place, from });
    }
  }
  return found.slice(0, 12);
}

export const km = (a: Place, b: Place) => {
  const y = (a.lat - b.lat) * 111;
  const x = (a.lng - b.lng) * 88;
  return Math.hypot(x, y);
};

/** 가까운 놀 곳. 같은 자리를 다른 이름으로 부르는 구역(300m 안)은 뺀다. */
export const nearbyFun = (place: Place, count: number) =>
  PLACES.filter((p) => p.fun && p !== place && km(place, p) > 0.3)
    .map((p) => ({ place: p, km: km(place, p) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
