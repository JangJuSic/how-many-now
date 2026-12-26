import { alarmFile } from '../../lib/alarm.ts';
import { readTrip } from '../../lib/board.ts';
import { hour } from '../../lib/crowd.ts';
import { siteUrl } from '../../lib/site.ts';

/** 첫 장소에 가기 1시간 전에 울리는 달력 파일. 열면 그 순서의 새 예측이 나온다. */
export function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const now = Date.now();
  const trip = readTrip(query.get('p'), query.get('t'), now);
  if (!trip) return new Response('없는 순서예요', { status: 404 });
  const name = trip.map((v) => `${hour(v.at)}${v.at % 3600e3 ? ' 30분' : ''} ${v.name}`).join(', ');
  const url = `${siteUrl()}/?${new URLSearchParams({ p: query.get('p')!, t: query.get('t')! })}`;
  return new Response(alarmFile({ name, url, at: trip[0].at, now, until: trip.at(-1)!.at + 3600e3 }), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="plan.ics"' },
  });
}
