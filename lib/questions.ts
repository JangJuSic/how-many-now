import { exactMatch, type Match } from './search.ts';

/** 화면 주소, 짧은 이름, GenRank 질문 */
export const QUESTIONS = [
  { key: '주말', chip: '주말', title: '주말에 가볼 만한 곳', slug: 'places-best-general' },
  { key: '핫플', chip: '핫플', title: '요즘 핫플', slug: 'places-best-general-2' },
  { key: '데이트', chip: '데이트', title: '데이트하기 좋은 곳', slug: 'travel-attractions-best-general-4' },
  { key: '아이와', chip: '아이와', title: '아이와 가기 좋은 곳', slug: 'attractions-families-ko' },
  { key: '비오는날', chip: '비 오는 날', title: '비 오는 날 실내에서 놀 곳', slug: 'travel-attractions-best-general-2' },
  { key: '야경', chip: '야경', title: '야경 보러 갈 곳', slug: 'travel-attractions-best-general-3' },
] as const;

export type Question = (typeof QUESTIONS)[number];

export type Pick = { name: string; ais: number; match?: Match };
export type Picks = { week: string; total: number; picks: Pick[] };

/* eslint-disable @typescript-eslint/no-explicit-any */
/** 이번 주 답변에서 장소마다 몇 개의 AI가 추천했는지 센다. 순위를 새로 만들지 않고 답변 수만 쓴다. */
export function countPicks(body: any): Picks | undefined {
  const answers = (body?.responses ?? []).filter((r: any) => r.status === 'ok');
  if (!answers.length || !body.week_start) return undefined;
  const byName = new Map<string, { ais: Set<string>; best: number }>();
  for (const r of answers) {
    for (const e of r.entities ?? []) {
      const row = byName.get(e.name) ?? { ais: new Set<string>(), best: 99 };
      row.ais.add(r.model_id);
      row.best = Math.min(row.best, e.rank ?? 99);
      byName.set(e.name, row);
    }
  }
  const picks = [...byName]
    .sort((a, b) => b[1].ais.size - a[1].ais.size || a[1].best - b[1].best)
    .map(([name, row]) => ({ name, ais: row.ais.size, match: exactMatch(name) }));
  return { week: body.week_start, total: new Set(answers.map((r: any) => r.model_id)).size, picks };
}

/** 2026-12-20 → 2026-52 주 (일요일에 시작하는 GenRank 주차) */
export function weekLabel(weekStart: string) {
  // 일요일 시작 주를 그 주 목요일이 속한 해의 주차로 센다.
  const thursday = new Date(Date.parse(`${weekStart}T00:00:00Z`) + 4 * 86400000);
  const year = thursday.getUTCFullYear();
  const day = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / 86400000);
  return `${year}-${String(Math.floor(day / 7) + 1).padStart(2, '0')} 주`;
}
