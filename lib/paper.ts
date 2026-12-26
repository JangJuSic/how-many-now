import { goodToGo } from './doors.ts';
import { crowdAt, hour, levelRank, people, type Crowd, type Level, type Range } from './crowd.ts';
import { calmAt, stepsOf } from './stage.ts';

/** 약간 붐빔이나 붐빔이 되면 바로잡고(fix), 보통까지만 오르면 덧붙이고(note), 내내 여유로우면 그대로 둔다(keep). */
export type Kind = 'fix' | 'note' | 'keep';

export type Report = {
  kind: Kind;
  /** 제목에서 AI의 말 다음에 오는 문장. "오후 2시부터 붐빕니다" */
  turn: string;
  /** 문이 열려 있는 동안 가장 붐비는 때. 지금이면 null */
  worst: number | null;
  /** 가장 붐비는 때의 값 */
  peak: Range & { level: Level };
  /** 가기 좋은 시각. 낮(오전 9시~오후 9시)의 여유로운 때를 먼저 고르고, 지금이면 null, 앞으로 없으면 undefined */
  best?: number | null;
};

const VERB: Record<Level, string> = { 여유: '여유롭습니다', 보통: '보통 수준입니다', '약간 붐빔': '약간 붐빕니다', 붐빔: '붐빕니다' };

const dayOf = (at: number) => Math.floor((at + 9 * 3600e3) / 86400e3);

/** AI가 문장에서 조용하다고 말한 어절을 뗀다. "붐비지 않아", "한산하게". "고즈넉함과"처럼 뒷말을 기다리는 조사는 뺀다. */
export function claimOf(text: string, word: string) {
  const start = text.indexOf(word);
  if (start < 0) return word;
  const from = text.lastIndexOf(' ', start) + 1;
  const end = text.indexOf(' ', start + word.length);
  return text.slice(from, end < 0 ? undefined : end).replace(/^[^가-힣]+|[^가-힣]+$/g, '').replace(/함[과을은이도]$/, '함');
}

/** 받침에 맞는 조사. 한글로 끝나지 않으면 받침이 없는 것으로 본다. */
export function josa(name: string, withFinal: string, without: string) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return name + (code >= 0 && code < 11172 && code % 28 ? withFinal : without);
}

/** 사람 수를 직접 말한 낱말일수록 앞에 둔다. "고즈넉하다"는 분위기를 말한 것일 수도 있다. */
export const plainness = (word: string) => (/붐비|한산|한적|적/.test(word) ? 0 : /조용/.test(word) ? 1 : /여유/.test(word) ? 2 : 3);

/**
 * AI의 말과 서울시의 지금 값, 12시간 예측을 견주어 정정 기사를 쓴다.
 * 문이 닫힌 때와 여는지 확인하지 못한 때는 보지 않는다. 볼 수 있는 때가 하나도 없으면 기사를 쓰지 않는다.
 */
export function report(crowd: Crowd, name: string): Report | undefined {
  const all = stepsOf(crowd);
  const open = all.filter((at) => goodToGo(name, at ?? crowd.at));
  if (!open.length) return undefined;
  const levelAt = (at: number | null) => crowdAt(crowd, at)!.level;
  const say = (at: number) => `${dayOf(at) > dayOf(crowd.at) ? '내일 ' : ''}${hour(at)}`;
  const from = (at: number | null) => (at === null ? '지금' : `${say(at)}부터`);

  const worst = open.reduce((a, b) => {
    const [x, y] = [crowdAt(crowd, a)!, crowdAt(crowd, b)!];
    return (levelRank(y.level) - levelRank(x.level) || y.max - x.max) > 0 ? b : a;
  });
  const peak = crowdAt(crowd, worst)!;
  const rank = levelRank(peak.level);
  const kind: Kind = rank >= 2 ? 'fix' : rank === 1 ? 'note' : 'keep';
  const free = all.filter((at) => calmAt(crowd, at, name));
  const daytime = free.find((at) => {
    const h = new Date((at ?? crowd.at) + 9 * 3600e3).getUTCHours();
    return h >= 9 && h <= 21;
  });
  const best = daytime !== undefined ? daytime : free[0];

  if (kind === 'keep') return { kind, turn: '고칠 것이 없습니다', worst, peak, best };

  const first = open.find((at) => levelRank(levelAt(at)) >= Math.min(rank, 2))!;
  return {
    kind, worst, peak,
    turn: `${from(first)} ${VERB[levelAt(first)]}`,
    best,
  };
}

/** 말의 앞뒤를 조금만 남긴 짧은 인용. 자른 쪽에는 …을 붙인다. */
export function clip(text: string, claim: string, after = 16) {
  const start = Math.max(0, text.indexOf(claim));
  const words = text.slice(start + claim.length).trimStart().split(' ');
  let tail = '';
  while (words.length && (tail + words[0]).length <= after) tail += `${words.shift()} `;
  tail = tail.replace(/[\s.,]+$/, '');
  return { before: start ? '…' : '', tail: words.length ? `${tail}…` : tail };
}

const UNITS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000];
/** 사람 그림을 가장 높이 쌓는 수 */
export const TALLEST = 10;

/** 사람 그림 하나가 몇 명인지. 가장 많은 때도 열 명 안으로 쌓이게 한다. */
export const headUnit = (crowd: Crowd) => {
  const most = Math.max(...stepsOf(crowd).map((at) => crowdAt(crowd, at)!.max));
  return UNITS.find((u) => most / u <= TALLEST) ?? 50_000;
};

/** 쌓을 사람 그림의 수. 사람이 아주 적어도 하나는 세운다. */
export const headsAt = (value: Range, unit: number) => Math.max(1, Math.round(value.max / unit));

/** AI에게 그대로 붙여 넣는 말 */
export const tellAi = (a: { asked: string; name: string; claim: string; turn: string; peak: Range; url: string }) =>
  `“${a.asked}”라는 질문에 AI가 ${josa(a.name, '을', '를')} 두고 “${a.claim}”라고 쓴 적이 있어. 그런데 서울시 자료로는 ${a.turn}. 많을 때는 최대 ${people(a.peak.max)}이야. 몇 시에 가면 덜 붐비는지도 함께 말해 줘.\n근거: ${a.url}`;

const ORDER: Kind[] = ['fix', 'note', 'keep'];
type Ranked = { word: string; text: string; week: string; report: Report };
/** 가장 크게 틀린 말부터. 같은 단계면 사람 수를 직접 말한 문장, 곧 붐빌 곳의 차례다. */
export const byImportance = (a: Ranked, b: Ranked) =>
  ORDER.indexOf(a.report.kind) - ORDER.indexOf(b.report.kind) ||
  levelRank(b.report.peak.level) - levelRank(a.report.peak.level) ||
  plainness(a.word) - plainness(b.word) ||
  (a.report.worst ?? 0) - (b.report.worst ?? 0);

/** 한 곳에 문장이 여럿이면 사람 수를 직접 말한 것, 새것, 짧은 것을 쓴다. */
export const byClarity = (a: Omit<Ranked, 'report'>, b: Omit<Ranked, 'report'>) =>
  plainness(a.word) - plainness(b.word) || b.week.localeCompare(a.week) || a.text.length - b.text.length;

/** 2026년 12월 27일 일요일 */
export const dateline = (ms: number) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'full' }).format(ms);
