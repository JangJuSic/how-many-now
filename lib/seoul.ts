import 'server-only';
import { unstable_cache } from 'next/cache';
import { airOf, type Air } from './air.ts';
import { MAX_AGE_MS, parseCrowd, parseLive, type Crowd, type LiveResult } from './crowd.ts';
import { readDusts, type Dusts } from './dust.ts';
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
  ['seoul-live-4'],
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

/** 121곳을 여럿이 나눠 받는다. 몇 곳이 실패해도 나머지를 쓰고, 절반도 못 받으면 던져서 캐시에 남기지 않는다. */
async function eachPlace<T>(what: string, workers: number, read: (place: Place) => Promise<T | undefined>): Promise<[string, T][]> {
  const waiting = [...PLACES];
  const found: [string, T][] = [];
  await Promise.all(
    Array.from({ length: workers }, async () => {
      for (let place = waiting.shift(); place; place = waiting.shift()) {
        try {
          const value = await read(place);
          if (value !== undefined) found.push([slugOf(place), value]);
        } catch (e) {
          report(place.name, e);
        }
      }
    }),
  );
  if (found.length < PLACES.length / 2) throw new Error(`${what} 값이 모자람`);
  return found.sort(([a], [b]) => a.localeCompare(b));
}

const readCrowds = () =>
  eachPlace('사람 수', 24, async (place): Promise<Crowd | undefined> => {
    const p = (await call('citydata_ppltn', place.name))?.['SeoulRtd.citydata_ppltn']?.[0];
    const result = p?.AREA_NM === place.name ? parseCrowd(p, Date.now()) : undefined;
    return result?.ok ? result.crowd : undefined;
  });
const readAirs = () =>
  eachPlace('날씨', 16, async (place): Promise<Air | undefined> => {
    const result = parseLive(await call('citydata', place.name), place.name, Date.now());
    return result.ok ? airOf(result) : undefined;
  });

/** 같은 서버에서 동시에 두 번 받지 않는다. */
const once = <T>(read: () => Promise<T>) => {
  let going: Promise<T> | undefined;
  return () => (going ??= read().finally(() => { going = undefined; }));
};
type Kept<T> = { got: number; list: [string, T][] };
/**
 * 받아 둔 값을 먼저 내주고, 10분이 넘었으면 뒤에서 새로 받는다. 그래야 여는 사람이 121곳을 기다리지 않는다.
 * 다만 받아 둔 지 most분이 넘은 값은 내주지 않고 새로 받은 값을 기다린다.
 */
function kept<T>(key: string, most: number, read: () => Promise<[string, T][]>) {
  const fresh = once(async (): Promise<Kept<T>> => ({ got: Date.now(), list: await read() }));
  const early = unstable_cache(fresh, [`${key}-early`], { revalidate: 600 });
  const exact = unstable_cache((_bucket: number) => fresh(), [`${key}-exact`], { revalidate: most * 60 });
  return async (): Promise<Record<string, T>> => {
    if (!process.env.SEOUL_API_KEY) return {};
    try {
      let found = await early();
      if (Date.now() - found.got > most * MINUTE) found = await exact(Math.floor(Date.now() / (10 * MINUTE)));
      return Object.fromEntries(found.list);
    } catch (e) {
      report(key, e);
      return {};
    }
  };
}
const loadCrowds = kept('seoul-crowds-ages', 25, readCrowds);
const loadAirs = kept('seoul-airs', 60, readAirs);

/** 121곳의 사람 수. 잰 지 오래된 값은 뺀다. */
export async function getCrowds(): Promise<Record<string, Crowd>> {
  const now = Date.now();
  return Object.fromEntries(Object.entries(await loadCrowds()).filter(([, c]) => now - c.at <= MAX_AGE_MS)
    .map(([slug, c]) => [slug, { ...c, forecast: c.forecast.filter((f) => f.at > now) }]));
}
/** 121곳의 먼지와 날씨 예보 */
export const getAirs = async (): Promise<Record<string, Air>> => loadAirs();

const FUN = new Set(PLACES.filter((p) => p.fun).map(slugOf));
/** 놀러 가는 곳만의 값 */
export const getMap = async (): Promise<Spot[]> => Object.entries(await getCrowds()).flatMap(([slug, crowd]) => (FUN.has(slug) ? [{ slug, crowd }] : []));

const AIR_BASE = process.env.AIR_API_BASE ?? 'https://air-quality-api.open-meteo.com';
/** 서울시 자료에는 먼지 예보가 없다. 예보 한 칸이 서울보다 넓어서 시청 자리 한 곳만 받는다. */
const loadDusts = unstable_cache(
  async (): Promise<Dusts> => {
    const res = await fetch(`${AIR_BASE}/v1/air-quality?latitude=37.5665&longitude=126.978&hourly=pm10,pm2_5&timeformat=unixtime&past_days=1&forecast_days=3`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`먼지 예보 응답 ${res.status}`);
    const dusts = readDusts(await res.json());
    if (!dusts.length) throw new Error('먼지 예보가 비어 있음');
    return dusts;
  },
  ['dusts-1'],
  { revalidate: 3600 },
);
export async function getDusts(): Promise<Dusts> {
  try {
    return await loadDusts();
  } catch (e) {
    report('먼지 예보', e);
    return [];
  }
}
