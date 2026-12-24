import { alarmFile } from '../../../lib/alarm.ts';
import { hour } from '../../../lib/crowd.ts';
import { planQuery, readPlan, type Stop } from '../../../lib/flow.ts';
import { stopByKey } from '../../../lib/outing.ts';
import { siteUrl } from '../../../lib/site.ts';

/** 첫 장소에 가기 1시간 전에 울리는 달력 파일. 열면 세 곳의 새 예측이 나온다. */
export function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const now = Date.now();
  const plan = readPlan(query.get('p'), query.get('t'), now);
  const stops = plan?.keys.map(stopByKey) ?? [];
  if (!plan || !stops.every((s): s is Stop => !!s)) return new Response('없는 계획이에요', { status: 404 });
  const name = stops.map((s, i) => `${hour(plan.times[i])} ${s.name}`).join(', ');
  const url = `${siteUrl()}/plan?${planQuery(stops, stops.map((_, i) => i), plan.times)}`;
  return new Response(alarmFile({ name, url, at: plan.times[0], now, until: plan.times.at(-1)! + 3600e3 }), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="plan.ics"' },
  });
}
