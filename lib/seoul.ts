import 'server-only';
import { unstable_cache } from 'next/cache';
import { MAX_AGE_MS, parseCrowd, parseLive, type Crowd, type LiveResult } from './crowd.ts';
import { PLACES, type Place } from './places.ts';
import { slugOf } from './search.ts';

const BASE = process.env.SEOUL_API_BASE ?? 'http://openapi.seoul.go.kr:8088';
const MINUTE = 60 * 1000;

async function call(service: string, name: string) {
  const res = await fetch(`${BASE}/${process.env.SEOUL_API_KEY}/json/${service}/1/5/${encodeURIComponent(name)}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`서울시 응답 ${res.status}`);
  return res.json();
}

// 주소에 키가 들어 있으므로 오류 이름만 남긴다.
const report = (what: string, e: unknown) => console.error('seoul', what, e instanceof Error ? e.name : 'error');

const loadLive = unstable_cache(
  // bucket이 캐시 열쇠에 들어가므로 시간이 지나면 옛 값을 먼저 보여주는 일이 없다.
  async (name: string, _bucket: number): Promise<LiveResult> => {
    const result = parseLive(await call('citydata', name), name, Date.now());
    // 던진 오류는 캐시에 남지 않아 다음 방문에서 다시 시도한다.
    if (!result.ok && result.reason === 'failed') throw new Error('서울시 응답에 자료가 없음');
    return result;
  },
  ['seoul-live-3'],
  { revalidate: 600 },
);

export async function getLive(place: Place): Promise<LiveResult> {
  if (!process.env.SEOUL_API_KEY) return { ok: false, reason: 'no-key' };
  try {
    const result = await loadLive(place.name, Math.floor(Date.now() / (5 * MINUTE)));
    if (result.ok && Date.now() - result.live.at > MAX_AGE_MS) return { ok: false, reason: 'old', at: result.live.at };
    return result;
  } catch (e) {
    report(place.name, e);
    return { ok: false, reason: 'failed' };
  }
}

export type Spot = { slug: string; crowd: Crowd };

const loadMap = unstable_cache(
  async (_bucket: number): Promise<Spot[]> => {
    const waiting = PLACES.filter((p) => p.fun);
    const total = waiting.length;
    const spots: Spot[] = [];
    await Promise.all(
      Array.from({ length: 12 }, async () => {
        for (let place = waiting.shift(); place; place = waiting.shift()) {
          try {
            const p = (await call('citydata_ppltn', place.name))?.['SeoulRtd.citydata_ppltn']?.[0];
            const result = p?.AREA_NM === place.name ? parseCrowd(p, Date.now()) : undefined;
            if (result?.ok) spots.push({ slug: slugOf(place), crowd: result.crowd });
          } catch (e) {
            report(place.name, e);
          }
        }
      }),
    );
    if (spots.length < total / 2) throw new Error('지도에 쓸 값이 모자람');
    return spots.sort((a, b) => a.slug.localeCompare(b.slug));
  },
  ['seoul-map'],
  { revalidate: 1200 },
);

/** 놀러 가는 곳 전체의 값. 10분에 한 번만 새로 받는다. */
export async function getMap(): Promise<Spot[]> {
  if (!process.env.SEOUL_API_KEY) return [];
  try {
    const spots = await loadMap(Math.floor(Date.now() / (10 * MINUTE)));
    return spots.filter((s) => Date.now() - s.crowd.at <= MAX_AGE_MS);
  } catch (e) {
    report('map', e);
    return [];
  }
}
