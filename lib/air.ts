import { clock, type LiveResult } from './crowd.ts';

/** 지금 잰 초미세먼지와 기온. 예보가 아니라서 잰 시각을 꼭 함께 보여준다. */
export type Air = { dust?: { label: string; value: number; at: string }; temp?: number };

export function airOf(result: LiveResult): Air {
  if (!result.ok) return {};
  const { dust, weather } = result.live;
  return {
    dust: dust && { label: dust.label.replace('매우나쁨', '매우 나쁨'), value: dust.value, at: clock(dust.at) },
    temp: weather?.temp,
  };
}
