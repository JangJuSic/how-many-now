import 'server-only';
import { unstable_cache } from 'next/cache';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cache } from 'react';
import { ASKED, collect, readWeek, type Collection, type Week } from './answers.ts';

const BASE = process.env.GENRANK_API_BASE ?? 'https://www.genrank.com/api/v2';

const loadLatest = unstable_cache(
  async (slug: string): Promise<Week> => {
    const res = await fetch(`${BASE}/questions/${slug}/results?language=ko`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`GenRank 응답 ${res.status}`);
    const week = readWeek(slug, await res.json());
    if (!week?.answers.length) throw new Error('GenRank 답변이 비어 있음');
    return week;
  },
  ['genrank-answers-2'],
  // 측정은 주 1회다. 새 주가 나온 날 안에 반영되도록 6시간마다 확인한다.
  { revalidate: 6 * 60 * 60 },
);

const loadHistory = async (): Promise<Week[]> => {
  try {
    return JSON.parse(await readFile(join(process.cwd(), 'data/history.json'), 'utf8'));
  } catch {
    return [];
  }
};

/** 지난 주는 저장해 둔 것, 이번 주는 새로 읽은 것을 쓴다. 한 화면에서 여러 번 불러도 한 번만 읽는다. */
const getWeeks = cache(async (): Promise<Week[]> => {
  const history = await loadHistory();
  const latest = process.env.GENRANK_API_KEY
    ? await Promise.all(
        ASKED.map((q) =>
          loadLatest(q.slug).catch((e) => {
            console.error('genrank', q.slug, e instanceof Error ? e.message : 'error');
            return undefined;
          }),
        ),
      )
    : [];
  const weeks = new Map(history.map((w) => [`${w.slug} ${w.week}`, w]));
  for (const w of latest) if (w) weeks.set(`${w.slug} ${w.week}`, w);
  return [...weeks.values()];
});

/** AI가 서울의 놀 곳을 조용하다고 쓴 문장 */
export async function getSaid(): Promise<Collection | undefined> {
  const weeks = await getWeeks();
  return weeks.length ? collect(weeks) : undefined;
}

/** 질문마다 가장 새 주의 답 */
export async function getAnswers(): Promise<Week[]> {
  const newest = new Map<string, Week>();
  for (const w of await getWeeks()) if (w.week > (newest.get(w.slug)?.week ?? '')) newest.set(w.slug, w);
  return [...newest.values()];
}
