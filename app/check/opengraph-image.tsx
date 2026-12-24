import { ogImage, OG_SIZE } from '../../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = '내가 받은 AI 답 확인하기';

export default function Image() {
  return ogImage('내가 받은 AI 답', '몇 명인지 확인하기');
}
