import { clock, type LiveResult, type Sky } from './crowd.ts';

/** 지금 잰 미세먼지(dust), 초미세먼지(fine), 날씨. 예보가 아니라서 잰 시각을 꼭 함께 보여준다. */
export type Air = { fine?: Dust; dust?: Dust; temp?: number; /** 비나 눈. 안 오면 "없음"이다. */ rain?: string; at?: string; /** 시각별 날씨 예보 */ skies?: Sky[] };
type Dust = { label: string; value: number };

export function airOf(result: LiveResult): Air {
  if (!result.ok) return {};
  const { dust, coarse, weather, skies } = result.live;
  const at = dust?.at ?? coarse?.at ?? weather?.at;
  return { fine: dust && { label: dust.label, value: dust.value }, dust: coarse && { label: coarse.label, value: coarse.value }, temp: weather?.temp, rain: weather?.now, at: at === undefined ? undefined : clock(at), skies };
}

/** 그 시각의 예보. 지금은 한 시간 안에 올 가장 가까운 예보를 쓴다. */
export const skyAt = (air: Air | undefined, at: number | null, now: number) =>
  air?.skies?.find((s) => (at === null ? Math.abs(s.at - now) <= 90 * 60e3 : s.at === at));
