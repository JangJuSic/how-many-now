import { ogImage, OG_SIZE } from '../../../lib/og.tsx';
import { placeBySlug, shortName } from '../../../lib/search.ts';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = '지금 사람 수 보기';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const place = placeBySlug(decodeURIComponent((await params).slug));
  return ogImage(place ? shortName(place) : '지금 가면', place ? '지금 몇 명 있을까?' : '몇 명 있을까?');
}
