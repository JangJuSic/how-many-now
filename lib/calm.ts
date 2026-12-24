import { crowdAt, hour, type Crowd } from './crowd.ts';
import { stepsOf } from './stage.ts';

/** 여유로운 시각을 "지금, 오전 9시~11시"처럼 잇는다. */
export function calmHours(crowd: Crowd) {
  const steps = stepsOf(crowd);
  const runs: [number | null, number | null][] = [];
  let open = false;
  for (const at of steps) {
    const calm = crowdAt(crowd, at)?.level === '여유';
    if (calm && open) runs[runs.length - 1][1] = at;
    else if (calm) runs.push([at, at]);
    open = calm;
  }
  if (!runs.length) return '앞으로 12시간 안에는 여유로운 때가 없어요';
  if (runs.length === 1 && runs[0][0] === null && runs[0][1] === steps.at(-1)) return '앞으로 12시간 내내 여유로워요';
  const name = (at: number | null) => (at === null ? '지금' : hour(at));
  return `여유로운 때: ${runs.map(([a, b]) => (a === b ? name(a) : `${name(a)}~${name(b)}`)).join(', ')}`;
}
