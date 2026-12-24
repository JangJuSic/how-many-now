import { ogImage, OG_SIZE } from '../../../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'AI 답에 나온 곳, 지금 몇 명?';

export default function Image() {
  return ogImage('AI 답에 나온 곳', '지금 몇 명?');
}
