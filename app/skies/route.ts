import { getAirs } from '../../lib/seoul.ts';

export const dynamic = 'force-dynamic';

/** 121곳의 먼지와 날씨 예보. 첫 화면이 열린 뒤 한 번 받는다. */
export async function GET() {
  const soon = Date.now() + 14 * 3600e3;
  const airs = await getAirs();
  return Response.json(Object.fromEntries(Object.entries(airs).map(([slug, a]) => [slug, { ...a, skies: a.skies?.filter((s) => s.at < soon) }])));
}
