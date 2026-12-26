export const LEVELS = ['여유', '보통', '약간 붐빔', '붐빔'] as const;
export type Level = (typeof LEVELS)[number];

export type Range = { min: number; max: number };
export type Forecast = Range & { at: number; level: Level };

/** 지도에 필요한 만큼의 값 */
export type Crowd = Range & {
  level: Level;
  /** 사람 수를 잰 시각 (ms) */
  at: number;
  forecast: Forecast[];
  /** 나이대 비율(%), 10살 미만부터 70대 이상까지. 지금 값만 있고 예측은 없다. */
  rates?: number[];
};

export type Event = { name: string; place: string; until: string; url: string };

/** 한 시각의 날씨 예보. sky는 비나 눈이 오면 그것, 안 오면 하늘 상태다. */
export type Sky = { at: number; temp: number; sky: string };

export type Live = Crowd & {
  /** 앞으로 24시간의 시각별 예보 */
  skies: Sky[];
  /** 서울시가 빈 값을 다른 값으로 채운 경우 */
  replaced: boolean;
  ages?: { label: string; rate: number }[];
  /** 그 동네에 살지 않는 사람의 비율(%) */
  visitors?: number;
  /** 초미세먼지(PM2.5) */
  dust?: { label: string; value: number; at: number };
  /** 미세먼지(PM10) */
  coarse?: { label: string; value: number; at: number };
  weather?: { temp: number; at: number; /** 지금 내리는 것. 안 오면 "없음" */ now?: string; rain?: string; sunset?: string };
  events: Event[];
};

export type Failure = { ok: false; reason: 'no-key' | 'wrong-place' | 'empty' | 'old' | 'failed'; at?: number };
export type CrowdResult = { ok: true; crowd: Crowd } | Failure;
export type LiveResult = { ok: true; live: Live } | Failure;

export const AGES = ['10살 미만', '10대', '20대', '30대', '40대', '50대', '60대', '70대 이상'];

/** 이보다 오래된 사람 수는 "지금"이라고 보여주지 않는다. */
export const MAX_AGE_MS = 90 * 60 * 1000;

const kst = (text: unknown) => {
  const m = typeof text === 'string' && text.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/);
  return m ? Date.parse(`${m[1]}T${m[2]}:00+09:00`) : NaN;
};
const count = (v: unknown) => (typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : NaN);
const decimal = (v: unknown) => (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : NaN);
const isLevel = (v: unknown): v is Level => LEVELS.includes(v as Level);

/* eslint-disable @typescript-eslint/no-explicit-any */
/** 인구 한 묶음을 읽는다. citydata와 citydata_ppltn의 모양이 같다. */
export function parseCrowd(p: any, now: number): CrowdResult {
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
  const rates = AGES.map((_, i) => decimal(p[`PPLTN_RATE_${i * 10}`]));
  return { ok: true, crowd: { level: p.AREA_CONGEST_LVL, min, max, at, forecast, rates: rates.some(Number.isNaN) ? undefined : rates } };
}

const SKIES: Record<string, string> = { 맑음: '맑음', 구름많음: '구름 많음', 흐림: '흐림' };

/** 시각별 날씨 예보. 모르는 값이 온 시각은 뺀다. */
function parseSkies(list: any): Sky[] {
  return (Array.isArray(list) ? list : []).flatMap((f: any) => {
    const m = String(f?.FCST_DT ?? '').match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/);
    const temp = decimal(f?.TEMP);
    const falling = String(f?.PRECPT_TYPE ?? '').trim();
    const sky = /[비눈빗]/.test(falling) ? falling.replace('/', '나 ') : SKIES[f?.SKY_STTS];
    return m && !Number.isNaN(temp) && sky ? [{ at: Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+09:00`), temp, sky }] : [];
  });
}

function parseEvents(list: any, now: number): Event[] {
  const today = new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
  return (Array.isArray(list) ? list : [])
    .map((e: any) => {
      const [from, until] = String(e?.EVENT_PERIOD ?? '').split('~').map((t) => t.trim());
      return { name: String(e?.EVENT_NM ?? '').replace(/，\s*/g, ', ').trim(), place: String(e?.EVENT_PLACE ?? '').trim(), from, until, url: String(e?.URL ?? '') };
    })
    .filter(
      (e) => e.name && e.until && e.from <= today && today <= e.until && !e.place.includes('온라인') && /^https:\/\/([\w-]+\.)*seoul\.go\.kr\//.test(e.url),
    )
    .sort((a, b) => a.until.localeCompare(b.until))
    .slice(0, 3)
    .map(({ name, place, until, url }) => ({ name, place, until, url }));
}

export function parseLive(body: any, name: string, now: number): LiveResult {
  const city = body?.CITYDATA;
  if (!city) return { ok: false, reason: 'failed' };
  // 시험용 키는 무엇을 물어도 광화문·덕수궁을 돌려준다. 이름이 다르면 절대 보여주지 않는다.
  if (city.AREA_NM !== name) return { ok: false, reason: 'wrong-place' };
  const p = city.LIVE_PPLTN_STTS?.[0];
  const result = parseCrowd(p, now);
  if (!result.ok) return result;

  const visitors = decimal(p.NON_RESNT_PPLTN_RATE);
  const w = city.WEATHER_STTS?.[0];
  const weatherAt = kst(w?.WEATHER_TIME);
  const fresh = now - weatherAt < 3 * 60 * 60 * 1000;
  const temp = decimal(w?.TEMP);
  const dust = (label: unknown, text: unknown) => {
    const value = count(text);
    return fresh && typeof label === 'string' && ['좋음', '보통', '나쁨', '매우 나쁨', '매우나쁨'].includes(label) && !Number.isNaN(value)
      ? { label: label.replace('매우나쁨', '매우 나쁨'), value, at: weatherAt }
      : undefined;
  };

  return {
    ok: true,
    live: {
      ...result.crowd,
      skies: parseSkies(w?.FCST24HOURS),
      replaced: p.REPLACE_YN === 'Y',
      ages: result.crowd.rates?.map((rate, i) => ({ label: AGES[i], rate })),
      visitors: Number.isNaN(visitors) ? undefined : visitors,
      dust: dust(w?.PM25_INDEX, w?.PM25),
      coarse: dust(w?.PM10_INDEX, w?.PM10),
      weather:
        fresh && !Number.isNaN(temp)
          ? { temp, at: weatherAt, now: typeof w.PRECPT_TYPE === 'string' && w.PRECPT_TYPE.trim() ? w.PRECPT_TYPE.trim() : undefined, rain: w.PCP_MSG || undefined, sunset: /^\d{2}:\d{2}$/.test(w.SUNSET) ? w.SUNSET : undefined }
          : undefined,
      events: parseEvents(city.EVENT_STTS, now),
    },
  };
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
export const about = (r: Range) => (r.min ? `약 ${people(r.min)}` : `${people(r.max)} 이하`);

export const clock = (ms: number) =>
  new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }).format(ms);

/** 12시는 오전인지 오후인지 헷갈려서 낮 12시, 밤 12시라고 쓴다. */
export const hour = (ms: number) =>
  new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric' }).format(ms).replace('오후 12시', '낮 12시').replace('오전 12시', '밤 12시');

/** 막대 아래에 쓰는 짧은 시각. "7시" */
export const shortHour = (ms: number) => hour(ms).split(' ')[1];

/** 지금 값, 또는 고른 시각의 예측 */
export const crowdAt = (c: Crowd, at: number | null): (Range & { level: Level }) | undefined =>
  at === null ? c : c.forecast.find((f) => f.at === at);
