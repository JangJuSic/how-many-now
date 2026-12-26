import { articleImage, coverImage } from '../../../lib/clipping.tsx';
import { getIssue } from '../../../lib/issue.ts';
import { OG_SIZE } from '../../../lib/og.tsx';
import { getAir } from '../../../lib/outing.ts';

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
  const article = (await getIssue()).articles.find((a) => a.slug === slug);
  return article ? articleImage(article, OG_SIZE, (await getAir([article]))[article.slug]) : coverImage(OG_SIZE);
}
