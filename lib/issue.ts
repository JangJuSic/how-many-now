import 'server-only';
import { cache } from 'react';
import { askedText, askedShort, entityUrl, questionUrl, weekName, type Collection, type Said } from './answers.ts';
import type { Crowd } from './crowd.ts';
import { byClarity, byImportance, claimOf, report, type Report } from './paper.ts';
import { PLACES } from './places.ts';
import { getSaid } from './said.ts';
import { flat, shortName, slugOf } from './search.ts';
import { getMap } from './seoul.ts';

/** 정정 기사 하나. 화면으로 그대로 보낸다. */
export type Article = {
  slug: string;
  name: string;
  /** 사람 수를 잰 구역이 이름과 다를 때만 */
  area?: string;
  /** 제목에 쓰는 AI의 말 */
  claim: string;
  text: string;
  word: string;
  ai: string;
  /** AI에게 한 질문 */
  asked: string;
  ask: string;
  source: string;
  week: string;
  questionUrl: string;
  entityUrl?: string;
  crowd: Crowd;
  report: Report;
};

export type Issue = { found?: Collection; crowds: Record<string, Crowd>; articles: Article[] };

/** 오늘의 기사들. 한 구역에 하나씩, 가장 크게 틀린 말부터 싣는다. */
export const getIssue = cache(async (): Promise<Issue> => {
  const [found, spots] = await Promise.all([getSaid(), getMap()]);
  const crowds: Record<string, Crowd> = Object.fromEntries(spots.map((s) => [s.slug, s.crowd]));
  const byPlace = new Map<string, Said[]>();
  for (const s of found?.said ?? []) byPlace.set(s.place, [...(byPlace.get(s.place) ?? []), s]);
  const articles = [...byPlace].flatMap(([placeName, said]) => {
    const place = PLACES.find((p) => p.name === placeName)!;
    const crowd = crowds[slugOf(place)];
    if (!crowd) return [];
    const area = shortName(place);
    // 문 닫은 곳을 말한 문장이면 같은 구역의 다른 문장을 본다.
    for (const s of [...said].sort(byClarity)) {
      // "창덕궁·종묘"처럼 묶인 구역에서 하나만 말했으면 그 이름으로 쓴다.
      const name = s.spot ?? area.split('·').find((part) => flat(part) === flat(s.said)) ?? area;
      const written = report(crowd, name);
      if (!written) continue;
      return [{
        slug: slugOf(place), name, area: name === area ? undefined : area, claim: claimOf(s.text, s.word), text: s.text, word: s.word, ai: s.ai,
        asked: askedText(s.asked), ask: s.asked, source: askedShort(s.asked), week: weekName(s.week), questionUrl: questionUrl(s.asked),
        entityUrl: s.entity ? entityUrl(s.entity) : undefined, crowd, report: written, order: s.week,
      }];
    }
    return [];
  });
  const sorted = articles.sort((a, b) => byImportance({ ...a, week: a.order }, { ...b, week: b.order }));
  return { found, crowds, articles: sorted.map(({ order: _, ...a }) => a) };
});

/** 새 답이 몇 개 왔고 다음 답이 언제 오는지 */
export function newsOf(found: Collection) {
  const latest = found.weeks[0];
  const next = new Date(Date.parse(`${latest}T00:00:00Z`) + 7 * 86400e3).toISOString().slice(0, 10);
  // 새 주는 보통 일요일에 시작한다. 열흘이 넘도록 새 답이 없으면 못 받은 것으로 보고 그대로 알린다.
  const late = Date.now() - Date.parse(`${next}T00:00:00Z`) > 3 * 86400e3;
  return late ? `새 AI 답을 아직 못 받았어요. ${weekName(latest)}에 받아 둔 답을 보여드려요.` : `새로 나온 말 ${found.fresh}개 (${weekName(latest)}). 다음 답은 ${weekName(next)}에 와요.`;
}
