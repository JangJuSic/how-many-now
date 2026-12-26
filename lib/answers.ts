import { quietQuotes, saysWhen, type Quote } from './quotes.ts';

/** 조용하다는 말을 찾아보는 GenRank 질문. 서울의 놀 곳이 답에 나오는 것만 골랐다. */
export const ASKED = [
  { slug: 'travel-attractions-best-general-4', short: '데이트 명소', text: '데이트하기 좋은 명소 추천해 줘' },
  { slug: 'attractions-families-ko', short: '가족 명소', text: '가족이 가기 좋은 명소는?' },
  { slug: 'places-best-general', short: '주말에 갈 곳', text: '주말에 가볼 만한 곳 추천해 줘' },
  { slug: 'places-best-general-2', short: '요즘 핫플', text: '요즘 사람들이 많이 가는 핫플 어디야?' },
  { slug: 'travel-attractions-best-general-2', short: '비 오는 날 명소', text: '비 오는 날 가기 좋은 실내 명소 추천해 줘' },
  { slug: 'travel-attractions-best-general-3', short: '야경 명소', text: '야경 예쁜 명소 어디야?' },
  { slug: 'travel-attractions-best-general', short: '관광 명소', text: '국내 관광 명소 추천해 줘' },
  { slug: 'landmarks-must-see-travelers-ko', short: '랜드마크', text: '여행자가 꼭 봐야 할 랜드마크는?' },
  { slug: 'cultural-best-general-8', short: '박물관', text: '국내 박물관 중에 가볼 만한 곳 추천해 줘' },
  { slug: 'cultural-best-general-9', short: '미술관', text: '요즘 가볼 만한 미술관 추천해 줘' },
  { slug: 'travel-unesco-best-general', short: '세계유산', text: '국내 유네스코 세계유산 중에 가볼 만한 곳 추천해 줘' },
  { slug: 'shopping-districts-popular-visitors-ko', short: '쇼핑 거리', text: '방문객에게 인기 있는 쇼핑 거리는?' },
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
/** 원문 링크에 쓰는 질문의 짧은 이름. 어느 질문의 답인지 누르기 전에 알 수 있게 한다. */
export const askedShort = (slug: string) => ASKED.find((q) => q.slug === slug)?.short ?? '원문';
export const askedText = (slug: string) => ASKED.find((q) => q.slug === slug)?.text ?? '';
export const questionUrl = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
/** GenRank 장소 쪽 주소 중 실제로 열리는 것(2026-12-27 확인). 답에 붙은 주소 가운데 없는 쪽이 있어, 확인한 것만 링크한다. */
const PLACES: Record<string, string> = {
  ...Object.fromEntries(
    ['경복궁', '국립중앙박물관', '덕수궁', '덕수궁-돌담길', '북촌한옥마을', '서순라길', '서울숲', '서울식물원', '서촌마을', '세빛섬', '연남동', '용산가족공원', '이태원', '익선동', '종묘', '창덕궁', '여의도-더현대-서울', '별마당-도서관-starfield-library'].map((s) => [s, s]),
  ),
  '더현대-서울': '여의도-더현대-서울',
  '별마당-도서관': '별마당-도서관-starfield-library',
};
export const entityUrl = (slug: string) => (Object.hasOwn(PLACES, slug) ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(PLACES[slug])}` : undefined);
/** 2026-12-20 → 12월 20일 주 */
export const weekName = (week: string) => `${Number(week.slice(5, 7))}월 ${Number(week.slice(8))}일 주`;

/** 새 답이 몇 개 왔고 다음 답이 언제 오는지 */
export function newsOf(found: Collection) {
  const latest = found.weeks[0];
  const next = new Date(Date.parse(`${latest}T00:00:00Z`) + 7 * 86400e3).toISOString().slice(0, 10);
  // 새 주는 보통 일요일에 시작한다. 열흘이 넘도록 새 답이 없으면 못 받은 것으로 보고 그대로 알린다.
  const late = Date.now() - Date.parse(`${next}T00:00:00Z`) > 3 * 86400e3;
  return late ? `새 AI 답을 아직 못 받았어요. ${weekName(latest)}에 받아 둔 답을 보여드려요.` : `새로 나온 말 ${found.fresh}개 (${weekName(latest)}). 다음 답은 ${weekName(next)}에 와요.`;
}
