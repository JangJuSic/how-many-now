import 'server-only';
import { unstable_cache } from 'next/cache';
import { countPicks, type Picks, type Question } from './questions.ts';

const BASE = process.env.GENRANK_API_BASE ?? 'https://www.genrank.com/api/v2';

const load = unstable_cache(
  async (slug: string): Promise<Picks> => {
    const res = await fetch(`${BASE}/questions/${slug}/results?language=ko`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`GenRank 응답 ${res.status}`);
    const picks = countPicks(await res.json());
    if (!picks) throw new Error('GenRank 답변이 비어 있음');
    return picks;
  },
  ['genrank-picks-2'],
  // 지수는 주 1회 바뀐다. 새 주가 나온 날 안에 반영되도록 6시간마다 확인한다.
  { revalidate: 6 * 60 * 60 },
);

export async function getPicks(question: Question): Promise<Picks | undefined> {
  if (!process.env.GENRANK_API_KEY) return undefined;
  try {
    return await load(question.slug);
  } catch (e) {
    console.error('genrank', question.slug, e instanceof Error ? e.message : 'error');
    return undefined;
  }
}

export const genrankUrl = (question: Question) => `https://www.genrank.com/ko-kr/q/${question.slug}`;
