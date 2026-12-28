import type { Air } from '../../lib/air.ts';
import type { At, Board, Visit } from '../../lib/board.ts';
import type { Spot } from '../../lib/spots.ts';

export const SCREENS = [
  { key: 'now', name: '지금' },
  { key: 'leave', name: '나설 때' },
  { key: 'board', name: '안내판' },
  { key: 'crowd', name: '사람들' },
  { key: 'route', name: '이동 순서' },
  { key: 'paper', name: '정정 기사' },
] as const;
export type ScreenKey = (typeof SCREENS)[number]['key'];
/** 처음 여는 화면. 다른 화면으로 바꾸려면 여기만 고친다. */
export const FIRST_SCREEN: ScreenKey = 'now';

/** 화면들이 함께 쓰는 자료와 할 일 */
export type App = {
  board: Board;
  airs: Record<string, Air>;
  /** 날씨를 받는 중인지 */
  airing: boolean;
  /** 지금 보는 곳. 한 화면에서 바꾸면 다른 화면도 따라 바뀐다. */
  spot: Spot;
  look: (name: string) => void;
  trip: Visit[];
  setTrip: (trip: Visit[]) => void;
  /** 담은 곳이면 가는 시각, 아니면 안내판의 시각 */
  timeOf: (name: string) => At;
  base: At;
  /** 가는 시각을 바꾼다. 다른 곳과 겹치면 둘이 맞바꾸고 그렇게 말한다. */
  move: (name: string, at: At) => void;
  /** 시각이 바뀐 까닭이나 못 담은 까닭 */
  note: string;
  setNote: (note: string) => void;
  go: (screen: ScreenKey) => void;
  askTime: (name: string, at: At, done: (at: At) => void) => void;
  askPlace: (ask: { title: string; current?: string; at: (spot: Spot) => At; taken?: string[]; done: (name: string) => void }) => void;
};
