import { ogImage, OG_SIZE } from '../../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = '서울 놀 곳, 지금 몇 명?';

export default function Image() {
  return ogImage('서울 놀 곳 70곳', '지금 몇 명?');
}
