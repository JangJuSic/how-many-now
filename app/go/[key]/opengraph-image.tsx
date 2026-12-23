import { ogImage, OG_SIZE } from '../../../lib/og.tsx';
import { QUESTIONS } from '../../../lib/questions.ts';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'AI가 추천한 곳을 지금 사람 적은 순서로 보기';

export default async function Image({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const q = QUESTIONS.find((x) => x.key === key);
  return ogImage(q?.title ?? '지금 가면', q ? '지금 덜 붐비는 순서' : '몇 명 있을까?');
}
