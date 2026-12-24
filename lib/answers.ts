import { quietQuotes, saysWhen, type Quote } from './quotes.ts';

/** 조용하다는 말을 찾아보는 GenRank 질문. 서울의 놀 곳이 답에 나오는 것만 골랐다. */
export const ASKED = [
  { slug: 'travel-attractions-best-general-4', text: '데이트하기 좋은 명소 추천해 줘' },
  { slug: 'attractions-families-ko', text: '가족이 가기 좋은 명소는?' },
  { slug: 'places-best-general', text: '주말에 가볼 만한 곳 추천해 줘' },
  { slug: 'places-best-general-2', text: '요즘 사람들이 많이 가는 핫플 어디야?' },
  { slug: 'travel-attractions-best-general-2', text: '비 오는 날 가기 좋은 실내 명소 추천해 줘' },
  { slug: 'travel-attractions-best-general-3', text: '야경 예쁜 명소 어디야?' },
  { slug: 'travel-attractions-best-general', text: '국내 관광 명소 추천해 줘' },
  { slug: 'landmarks-must-see-travelers-ko', text: '여행자가 꼭 봐야 할 랜드마크는?' },
  { slug: 'cultural-best-general-8', text: '국내 박물관 중에 가볼 만한 곳 추천해 줘' },
  { slug: 'cultural-best-general-9', text: '요즘 가볼 만한 미술관 추천해 줘' },
  { slug: 'travel-unesco-best-general', text: '국내 유네스코 세계유산 중에 가볼 만한 곳 추천해 줘' },
  { slug: 'shopping-districts-popular-visitors-ko', text: '방문객에게 인기 있는 쇼핑 거리는?' },
] as const;

/** 한 질문에 AI들이 한 주에 한 답. API 응답에서 쓰는 것만 남긴다. */
export type Week = {
  slug: string;
  week: string;
  answers: { ai: string; text: string; entities: { slug: string; name: string }[] }[];
};

export type Said = Quote & { ai: string; asked: string; week: string; /** GenRank에 있는 그 장소의 주소 */ entity?: string };

/* eslint-disable @typescript-eslint/no-explicit-any */
export function readWeek(slug: string, body: any): Week | undefined {
  if (!body?.week_start || !Array.isArray(body.responses)) return undefined;
  const names = new Map<string, string>((body.models ?? []).map((m: any) => [m.model_id, m.name]));
  const answers = body.responses
    .filter((r: any) => r.status === 'ok' && typeof r.response_text === 'string' && r.response_text)
    .map((r: any) => ({
      ai: names.get(r.model_id) ?? r.model_id,
      text: r.response_text,
      // 답에 나온 순서대로 둔다. 순서가 이 앱의 자료다.
      entities: [...(r.entities ?? [])].sort((a: any, b: any) => (a.rank ?? 0) - (b.rank ?? 0)).map((e: any) => ({ slug: e.slug, name: e.name })),
    }));
  return { slug, week: body.week_start, answers };
}

const bare = (name: string) => name.replace(/\s|\(.*?\)/g, '');

export function saidIn(week: Week): Said[] {
  return week.answers.flatMap((a) =>
    quietQuotes(a.text).map((q) => ({
      ...q,
      ai: a.ai,
      asked: week.slug,
      week: week.week,
      entity: a.entities.find((e) => bare(e.name) === bare(q.said))?.slug,
    })),
  );
}

export type Collection = { weeks: string[]; answers: number; said: Said[]; /** 가장 새 주에 처음 나온 문장 수 */ fresh: number };

/** 여러 주의 답을 모은다. 같은 AI가 같은 말을 되풀이하면 가장 새것 하나만 남긴다. */
export function collect(weeks: Week[]): Collection {
  const sorted = [...weeks].sort((a, b) => b.week.localeCompare(a.week));
  const seen = new Set<string>();
  const all = sorted.flatMap(saidIn);
  const before = new Set(all.filter((s) => s.week !== sorted[0]?.week).map((s) => s.text));
  const said = all.filter((s) => {
    const key = `${s.ai} ${s.text}`;
    return !seen.has(key) && seen.add(key);
  });
  return {
    weeks: [...new Set(sorted.map((w) => w.week))],
    answers: sorted.reduce((n, w) => n + w.answers.length, 0),
    said,
    fresh: said.filter((s) => s.week === sorted[0]?.week && !before.has(s.text)).length,
  };
}

export const withTime = (said: Said[]) => said.filter((s) => saysWhen(s.text)).length;
export const askedText = (slug: string) => ASKED.find((q) => q.slug === slug)?.text ?? '';
export const questionUrl = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const entityUrl = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
/** 2026-12-20 → 12월 20일 주 */
export const weekName = (week: string) => `${Number(week.slice(5, 7))}월 ${Number(week.slice(8))}일 주`;
