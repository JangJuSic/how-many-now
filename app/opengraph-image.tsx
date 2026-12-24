import { ogImage, OG_SIZE } from '../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'AI가 고른 세 곳, 사람들과 엇갈려 가기';

export default function Image() {
  return ogImage('AI가 고른 세 곳,', '사람들과 엇갈려 가기');
}
