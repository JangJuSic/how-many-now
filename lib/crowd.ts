export const LEVELS = ['여유', '보통', '약간 붐빔', '붐빔'] as const;
export type Level = (typeof LEVELS)[number];

export type Forecast = { at: number; level: Level; min: number; max: number };

export type Live = {
  level: Level;
  min: number;
  max: number;
  /** 사람 수를 잰 시각 (ms) */
  at: number;
  /** 서울시가 빈 값을 다른 값으로 채운 경우 */
  replaced: boolean;
  forecast: Forecast[];
  dust?: { label: string; value: number; at: number };
};

export type LiveResult =
  | { ok: true; live: Live }
  | { ok: false; reason: 'no-key' | 'wrong-place' | 'empty' | 'old' | 'failed'; at?: number };

/** 이보다 오래된 사람 수는 "지금"이라고 보여주지 않는다. */
export const MAX_AGE_MS = 90 * 60 * 1000;

const kst = (text: unknown) => {
  const m = typeof text === 'string' && text.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/);
  return m ? Date.parse(`${m[1]}T${m[2]}:00+09:00`) : NaN;
};
const count = (v: unknown) => (typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : NaN);
const isLevel = (v: unknown): v is Level => LEVELS.includes(v as Level);

/* eslint-disable @typescript-eslint/no-explicit-any */
export function parseLive(body: any, name: string, now: number): LiveResult {
  const city = body?.CITYDATA;
  if (!city) return { ok: false, reason: 'failed' };
  // 시험용 키는 무엇을 물어도 광화문·덕수궁을 돌려준다. 이름이 다르면 절대 보여주지 않는다.
  if (city.AREA_NM !== name) return { ok: false, reason: 'wrong-place' };

  const p = city.LIVE_PPLTN_STTS?.[0];
  const min = count(p?.AREA_PPLTN_MIN);
  const max = count(p?.AREA_PPLTN_MAX);
  const at = kst(p?.PPLTN_TIME);
  if (!p || !isLevel(p.AREA_CONGEST_LVL) || Number.isNaN(min + max + at)) return { ok: false, reason: 'empty' };
  if (now - at > MAX_AGE_MS) return { ok: false, reason: 'old', at };

  const forecast: Forecast[] = (Array.isArray(p.FCST_PPLTN) ? p.FCST_PPLTN : [])
    .map((f: any) => ({
      at: kst(f.FCST_TIME),
      level: f.FCST_CONGEST_LVL,
      min: count(f.FCST_PPLTN_MIN),
      max: count(f.FCST_PPLTN_MAX),
    }))
    .filter((f: Forecast) => isLevel(f.level) && !Number.isNaN(f.at + f.min + f.max) && f.at > now);

  const w = city.WEATHER_STTS?.[0];
  const value = count(w?.PM25);
  const dustAt = kst(w?.WEATHER_TIME);
  const dust =
    ['좋음', '보통', '나쁨', '매우 나쁨', '매우나쁨'].includes(w?.PM25_INDEX) &&
    !Number.isNaN(value + dustAt) &&
    now - dustAt < 3 * 60 * 60 * 1000
      ? { label: w.PM25_INDEX as string, value, at: dustAt }
      : undefined;

  return { ok: true, live: { level: p.AREA_CONGEST_LVL, min, max, at, replaced: p.REPLACE_YN === 'Y', forecast, dust } };
}

export const levelRank = (level: Level) => LEVELS.indexOf(level);

export const LEVEL_TEXT: Record<Level, string> = {
  여유: '여유로워요',
  보통: '보통이에요',
  '약간 붐빔': '약간 붐벼요',
  붐빔: '많이 붐벼요',
};

/** 8000 → 8,000명, 15000 → 1만 5,000명 */
export function people(n: number) {
  const man = Math.floor(n / 10000);
  const rest = n % 10000;
  if (!man) return `${n.toLocaleString('ko-KR')}명`;
  return rest ? `${man}만 ${rest.toLocaleString('ko-KR')}명` : `${man}만 명`;
}

/** 목록과 문장 속에서 쓰는 대략적인 인원. 0명부터 시작하는 추정은 위쪽 값으로 말한다. */
export const about = (r: { min: number; max: number }) => (r.min ? `약 ${people(r.min)}` : `${people(r.max)} 이하`);

export const clock = (ms: number) =>
  new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }).format(ms);

export const hour = (ms: number) =>
  new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric' }).format(ms);
