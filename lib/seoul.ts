import 'server-only';
import { unstable_cache } from 'next/cache';
import { MAX_AGE_MS, parseLive, type LiveResult } from './crowd.ts';
import type { Place } from './places.ts';

const BASE = process.env.SEOUL_API_BASE ?? 'http://openapi.seoul.go.kr:8088';
const FIVE_MINUTES = 5 * 60 * 1000;

const load = unstable_cache(
  // bucket이 캐시 열쇠에 들어가므로 5분이 지나면 옛 값을 먼저 보여주는 일이 없다.
  async (name: string, _bucket: number): Promise<LiveResult> => {
    const key = process.env.SEOUL_API_KEY;
    const res = await fetch(`${BASE}/${key}/json/citydata/1/5/${encodeURIComponent(name)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`서울시 응답 ${res.status}`);
    const result = parseLive(await res.json(), name, Date.now());
    // 던진 오류는 캐시에 남지 않아 다음 방문에서 다시 시도한다.
    if (!result.ok && result.reason === 'failed') throw new Error('서울시 응답에 자료가 없음');
    return result;
  },
  ['seoul-live'],
  { revalidate: 600 },
);

export async function getLive(place: Place): Promise<LiveResult> {
  if (!process.env.SEOUL_API_KEY) return { ok: false, reason: 'no-key' };
  try {
    const result = await load(place.name, Math.floor(Date.now() / FIVE_MINUTES));
    if (result.ok && Date.now() - result.live.at > MAX_AGE_MS) {
      return { ok: false, reason: 'old', at: result.live.at };
    }
    return result;
  } catch (e) {
    // 주소에 키가 들어 있으므로 오류 이름만 남긴다.
    console.error('seoul-live', place.name, e instanceof Error ? e.name : 'error');
    return { ok: false, reason: 'failed' };
  }
}
