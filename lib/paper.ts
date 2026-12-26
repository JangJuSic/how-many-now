import { doorsAt, goodToGo } from './doors.ts';
import { crowdAt, hour, levelRank, people, type Crowd, type Level, type Range } from './crowd.ts';
import { calmAt, stepsOf } from './stage.ts';

/** 약간 붐빔이나 붐빔이 되면 바로잡고(fix), 보통까지만 오르면 덧붙이고(note), 내내 여유로우면 그대로 둔다(keep). */
export type Kind = 'fix' | 'note' | 'keep';

export type Report = {
  kind: Kind;
  /** 제목에서 AI의 말 다음에 오는 문장. "오후 2시부터 붐빕니다" */
  turn: string;
  /** 서울시 자료로 쓴 본문 */
  body: string;
  /** 문이 열려 있는 동안 가장 붐비는 때. 지금이면 null */
  worst: number | null;
  /** 가장 붐비는 때의 값 */
  peak: Range & { level: Level };
  /** 앞으로 여유로워지는 첫 시각. 지금 여유롭거나 그런 때가 없으면 없다. */
  calm?: number;
};

const VERB: Record<Level, string> = { 여유: '여유롭습니다', 보통: '‘보통’입니다', '약간 붐빔': '약간 붐빕니다', 붐빔: '붐빕니다' };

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
  const hours = crowd.forecast.length;
  const gated = doorsAt(name, crowd.at).state !== 'free';

  if (kind === 'keep') {
    const span = hours ? `앞으로 ${hours}시간 가운데 ${gated ? '문 여는 동안은 ' : ''}내내 여유롭습니다.` : '지금 여유롭습니다.';
    return { kind, turn: '고칠 것이 없습니다', body: `서울시 ${hours ? '예측으로는 ' : '자료로는 '}${span} 가장 많을 때도 최대 ${people(peak.max)}입니다.`, worst, peak };
  }

  const first = open.find((at) => levelRank(levelAt(at)) >= Math.min(rank, 2))!;
  const start = levelAt(first);
  const most = `${worst === null ? '지금' : `${say(worst)}에는`} 최대 ${people(peak.max)}${worst === null ? '이 있습니다' : peak.level === start ? '이 모입니다' : `이 모여 ${VERB[peak.level]}`}`;
  const turn = `${from(first)} ${VERB[start]}`;

  // 처음으로 여유로운 때부터 그 여유가 끝나는 때까지를 말한다.
  const i = all.findIndex((at) => calmAt(crowd, at, name));
  const until = i < 0 ? undefined : all.slice(i).find((at) => !calmAt(crowd, at, name));
  const calm = i < 0
    ? `앞으로 ${hours}시간 안에는 ${gated ? '문이 열려 있고 ' : ''}여유로운 때가 없습니다.`
    : `여유로운 때는 ${from(all[i]).replace(/^지금$/, '지금부터')}${until ? ` ${say(until)} 전까지` : ''}입니다.`;
  return {
    kind, turn, worst, peak,
    body: `서울시 ${first === null && worst === null ? '자료로는' : '예측으로는'} ${turn}. ${most}. ${calm}`,
    calm: i > 0 ? all[i]! : undefined,
  };
}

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
