import { articleImage } from '../../../../lib/clipping.tsx';
import { getIssue } from '../../../../lib/issue.ts';
import { getAir } from '../../../../lib/outing.ts';

/** 대화방에 보내는 정정 기사 그림. 문장과 사람 수는 모두 서버가 가진 자료에서만 가져온다. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  let slug = '';
  try {
    slug = decodeURIComponent((await params).slug);
  } catch {
    // 주소가 깨졌으면 아래에서 없는 기사로 처리한다.
  }
  const article = (await getIssue()).articles.find((a) => a.slug === slug);
  return article ? articleImage(article, { width: 1080, height: 1080 }, (await getAir([article]))[article.slug]) : new Response('지금은 이곳의 기사가 없어요', { status: 404 });
}
