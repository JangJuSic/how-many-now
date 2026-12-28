/** 시각별 먼지 예보. 정시(ms), 미세먼지, 초미세먼지(㎍/㎥)의 차례다. */
export type Dusts = [number, number, number][];
export type Dusty = { label: string; value: number };

/** 환경부 예보 등급의 위쪽 끝(㎍/㎥) */
const DUST = [30, 80, 150];
const FINE = [15, 35, 75];
const LABELS = ['좋음', '보통', '나쁨', '매우 나쁨'];
const grade = (value: number, tops: number[]): Dusty => {
  const round = Math.round(value);
  const i = tops.findIndex((top) => round <= top);
  return { label: LABELS[i < 0 ? 3 : i], value: round };
};

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Open-Meteo 응답에서 시각마다의 값을 읽는다. 하나라도 빠진 시각은 버린다. */
export function readDusts(body: any): Dusts {
  const { time, pm10, pm2_5 } = body?.hourly ?? {};
  if (![time, pm10, pm2_5].every(Array.isArray)) return [];
  return time.flatMap((t: unknown, i: number): Dusts => {
    const row = [t, pm10[i], pm2_5[i]];
    return row.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) ? [[(t as number) * 1000, pm10[i], pm2_5[i]]] : [];
  });
}

/** 그 시각의 예보. 없으면 undefined이고, 가까운 시각의 값으로 때우지 않는다. */
export function dustAt(dusts: Dusts | undefined, at: number): { dust: Dusty; fine: Dusty } | undefined {
  const hour = at - (at % 3600e3);
  const row = dusts?.find(([t]) => t === hour);
  return row && { dust: grade(row[1], DUST), fine: grade(row[2], FINE) };
}
