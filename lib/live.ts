import 'server-only';
import { cache } from 'react';
import { askedShort, askedText, entityUrl, newsOf, questionUrl, weekName, type Said } from './answers.ts';
import { crowdOf, firstTrip, packCrowds, storyOf, type Board, type Told } from './board.ts';
import { byClarity, claimOf } from './paper.ts';
import { getSaid } from './said.ts';
import { getAirs, getCrowds, getDusts } from './seoul.ts';
import { SPOTS, spotByPath, spotOf, spotSaid, type Spot } from './spots.ts';

/** 기다릴 수 있는 만큼만 기다린다. 늦거나 실패하면 undefined */
export const within = <T>(wait: Promise<T>, ms: number) => Promise.race([wait.catch(() => undefined), new Promise<undefined>((done) => setTimeout(() => done(undefined), ms))]);

/** 장소마다 AI가 조용하다고 쓴 문장 하나 */
const getTold = cache(async (): Promise<Pick<Board, 'told' | 'news'>> => {
  const found = await getSaid();
  const bySpot = new Map<string, Said[]>();
  for (const s of found?.said ?? []) {
    const spot = spotSaid(s);
    if (spot) bySpot.set(spot.name, [...(bySpot.get(spot.name) ?? []), s]);
  }
  const told = Object.fromEntries([...bySpot].map(([name, list]): [string, Told] => {
    const [s] = [...list].sort(byClarity);
    return [name, {
      claim: claimOf(s.text, s.word), text: s.text, ai: s.ai, asked: askedText(s.asked), source: askedShort(s.asked), week: weekName(s.week),
      url: questionUrl(s.asked), entityUrl: s.entity ? entityUrl(s.entity) : undefined,
    }];
  }));
  return { told, news: found && newsOf(found) };
});

/** 네 화면의 자료. 날씨는 늦으면 두고 간다. 화면이 열린 뒤 /skies에서 받는다. */
export const getBoard = cache(async (): Promise<Board> => {
  const airs = getAirs();
  const dusts = within(getDusts(), 1500);
  const [{ told, news }, crowds] = await Promise.all([getTold(), getCrowds()]);
  const now = Date.now();
  const board: Board = { now, ...packCrowds(crowds, now), airs: {}, told, news, state: Object.keys(crowds).length ? undefined : 'down' };
  const ready = (await within(airs, 700)) ?? {};
  // 먼저 보이는 곳의 것만 첫 HTML에 담는다.
  for (const name of [...Object.keys(told), ...firstTrip(board).map((v) => v.name)]) {
    const { slug } = spotOf(name)!;
    if (ready[slug]) board.airs[slug] = ready[slug];
  }
  // 먼지 예보는 볼 시각의 것만 보낸다.
  board.dusts = (await dusts)?.filter(([t]) => t > now - 3600e3 && t < now + 15 * 3600e3);
  return board;
});

/** 사람 수가 늦을 때 먼저 보여줄 화면의 자료. 장소와 AI의 말, 원문 링크가 있다. */
export async function getEarly(): Promise<Board> {
  const { told, news } = (await within(getTold(), 800)) ?? { told: {}, news: undefined };
  return { now: Date.now(), hours: [], zones: {}, airs: {}, told, news, state: 'waiting' };
}

/** 주소가 가리키는 곳. 구역 주소면 그 구역에서 AI가 말한 곳을 먼저 고른다. */
export function spotInPath(path: string, told: Board['told']): Spot | undefined {
  const spot = spotByPath(path);
  if (!spot || spot.name in told || spot.slug !== path) return spot;
  return SPOTS.find((s) => s.slug === path && s.name in told) ?? spot;
}

/** 그림으로 만들 기사. AI의 말이나 사람 수가 없으면 없다. */
export async function getClipping(path: string) {
  const board = await getBoard();
  const spot = spotInPath(path, board.told);
  const report = spot && storyOf(board, spot);
  const told = spot && board.told[spot.name];
  if (!spot || !report || !told) return undefined;
  return { article: { name: spot.name, area: spot.zone, claim: told.claim, ai: told.ai, report, crowd: { ...crowdOf(board, spot)!, at: board.measured! } }, air: board.airs[spot.slug] };
}
