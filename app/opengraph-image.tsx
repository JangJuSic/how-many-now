import { ogImage, OG_SIZE } from '../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = '지금 가면 몇 명 있을까?';

export default function Image() {
  return ogImage('지금 가면', '몇 명 있을까?');
}
