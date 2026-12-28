import { alarmFile } from '../../../lib/alarm.ts';
import { RIDES } from '../../../lib/leave.ts';
import { hrefOf, placeBySlug, shortName } from '../../../lib/search.ts';
import { siteUrl } from '../../../lib/site.ts';

const DAY = 24 * 60 * 60 * 1000;

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  let slug = '';
  try {
    slug = decodeURIComponent((await params).slug);
  } catch {
    // 주소가 깨졌으면 아래에서 없는 곳으로 처리한다.
  }
  const place = placeBySlug(slug);
  const query = new URL(req.url).searchParams;
  const at = Number(query.get('at'));
  const ride = RIDES.find((m) => String(m) === query.get('ride'));
  const now = Date.now();
  if (!place || !Number.isInteger(at) || Math.abs(at - now) > 2 * DAY) return new Response('없는 약속이에요', { status: 404 });
  return new Response(alarmFile({ name: shortName(place), url: `${siteUrl()}${hrefOf(place)}?at=${at}`, at, now, ride }), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="plan.ics"' },
  });
}
