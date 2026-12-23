import { ogImage, OG_SIZE } from '../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'AI가 조용하다던 그곳, 지금 몇 명?';

export default function Image() {
  return ogImage('AI가 조용하다던', '그곳, 지금 몇 명?');
}
