import { airOf } from '../../../lib/air.ts';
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
  return Response.json(airOf(await getLive(place)));
}
