export type Sky = 'day' | 'night';

/** 서울에서 해가 떠 있는지 계산한다. 일출·일몰과 몇 분 안으로 맞는다. */
export function skyAt(ms: number): Sky {
  const rad = Math.PI / 180;
  const days = ms / 86400000 - 10957.5;
  const g = (357.529 + 0.98560028 * days) * rad;
  const q = 280.459 + 0.98564736 * days;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = 23.439 * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / rad;
  const sidereal = 280.46062 + 360.98564737 * days + 126.98;
  const h = (sidereal - ra) * rad;
  const lat = 37.56 * rad;
  const altitude = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h)) / rad;
  return altitude > -0.83 ? 'day' : 'night';
}
