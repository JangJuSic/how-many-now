import { articleImage, coverImage } from '../../../lib/clipping.tsx';
import { getClipping } from '../../../lib/live.ts';
import { OG_SIZE } from '../../../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'AI의 말을 바로잡는 정정 기사';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  let slug = '';
  try {
    slug = decodeURIComponent((await params).slug);
  } catch {
    // 주소가 깨졌으면 표지를 보여준다.
  }
  const found = await getClipping(slug);
  return found ? articleImage(found.article, OG_SIZE, found.air) : coverImage(OG_SIZE);
}
