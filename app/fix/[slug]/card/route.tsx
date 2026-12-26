import { articleImage } from '../../../../lib/clipping.tsx';
import { getClipping } from '../../../../lib/live.ts';

/** 대화방에 보내는 정정 기사 그림. 문장과 사람 수는 모두 서버가 가진 자료에서만 가져온다. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  let slug = '';
  try {
    slug = decodeURIComponent((await params).slug);
  } catch {
    // 주소가 깨졌으면 아래에서 없는 기사로 처리한다.
  }
  const found = await getClipping(slug);
  return found ? articleImage(found.article, { width: 1080, height: 1080 }, found.air) : new Response('지금은 이곳의 기사가 없어요', { status: 404 });
}
