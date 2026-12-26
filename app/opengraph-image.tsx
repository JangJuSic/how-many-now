import { coverImage } from '../lib/clipping.tsx';
import { OG_SIZE } from '../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = '오늘의 정정. AI가 조용하다던 그곳, 오늘은 붐빕니다';

export default async function Image() {
  return coverImage(OG_SIZE);
}
