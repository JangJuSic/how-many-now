import { coverImage } from '../lib/clipping.tsx';
import { OG_SIZE } from '../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = '지금 가도 될까? AI가 조용하다던 그곳, 오늘은 붐빕니다';

export default async function Image() {
  return coverImage(OG_SIZE);
}
