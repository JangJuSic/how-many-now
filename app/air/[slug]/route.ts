import { clock } from '../../../lib/crowd.ts';
import { placeBySlug } from '../../../lib/search.ts';
import { getLive } from '../../../lib/seoul.ts';

/** 한 곳의 초미세먼지와 기온. 값이 없으면 빈 채로 보낸다. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  let slug = '';
  try {
    slug = decodeURIComponent((await params).slug);
  } catch {
    // 주소가 깨졌으면 아래에서 없는 곳으로 처리한다.
  }
  const place = placeBySlug(slug);
  if (!place) return Response.json({}, { status: 404 });
  const result = await getLive(place);
  if (!result.ok) return Response.json({});
  const { dust, weather } = result.live;
  return Response.json({
    dust: dust && { label: dust.label, value: dust.value, at: clock(dust.at) },
    temp: weather?.temp,
  });
}
