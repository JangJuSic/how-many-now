import { flat } from './search.ts';

/**
 * 문이 있는 곳의 여는 시간. 2026년 12월 24일에 아래 주소에서 확인했다.
 * 겨울 시간이고 2월부터 바뀌는 곳이 있어서, UNTIL이 지나면 스스로 "모름"이 된다.
 */
export const CHECKED = '12월 24일';
const UNTIL = '2027-01-31';

type Day = { date: string; /** 일요일이 0 */ dow: number };
type Hours = { open: string; close: string; /** 입장 마감. 따로 적혀 있지 않으면 없다. */ last?: string };
type Rule = { url: string; until?: string; /** 쉬는 날이면 undefined */ on: (day: Day) => Hours | undefined };

const NEW_YEAR = '2027-01-01';
const weekend = ({ dow, date }: Day) => dow === 0 || dow === 6 || date === '2026-12-25' || date === NEW_YEAR;
const daily = (open: string, close: string, last?: string) => () => ({ open, close, last });
/** 쉬는 요일이 있는 곳. 1월 31일까지는 쉬는 요일과 겹치는 공휴일이 없다. */
const closedOn = (dows: number[], hours: Hours, newYear = false) => ({ dow, date }: Day) => (dows.includes(dow) || (newYear && date === NEW_YEAR) ? undefined : hours);

const PALACE = 'https://royal.khs.go.kr/ROYAL/contents/R702000000.do';
const COEX = 'https://www.starfield.co.kr/coexmall/starfieldLibrary/library.do';
const TOWER = 'https://www.nseoultower.co.kr/visit/use.asp';
const ZOO = 'https://grandpark.seoul.go.kr/main/ko.do';
const WORLDCUP = 'https://parks.seoul.go.kr/park/detailView.do?key=2604070019&pIdx=6';
const WINTER = 'https://mediahub.seoul.go.kr/archives/2020367';
const MON = 1;
const TUE = 2;

const tower: Rule = { url: TOWER, on: (d) => (weekend(d) ? { open: '10:00', close: '23:00', last: '22:30' } : { open: '10:00', close: '22:30', last: '22:00' }) };
const coex: Rule = { url: COEX, on: daily('10:30', '22:00') };
const zoo: Rule = { url: ZOO, on: daily('09:00', '17:00', '16:00') };
const worldcup: Rule = { url: WORLDCUP, on: daily('06:00', '21:00') };
const museum: Rule = {
  url: 'https://www.museum.go.kr/MUSEUM/contents/M0101000000.do?menuId=tour-guidance',
  on: ({ dow, date }) => (date === NEW_YEAR ? undefined : dow === 3 || dow === 6 ? { open: '09:30', close: '21:00', last: '20:30' } : { open: '09:30', close: '17:30', last: '17:00' }),
};

const RULES: Record<string, Rule> = {
  경복궁: { url: PALACE, on: closedOn([TUE], { open: '09:00', close: '17:00', last: '16:00' }) },
  창덕궁: { url: PALACE, on: closedOn([MON], { open: '09:00', close: '17:30', last: '16:30' }) },
  덕수궁: { url: PALACE, on: closedOn([MON], { open: '09:00', close: '21:00', last: '20:00' }) },
  종묘: { url: PALACE, on: closedOn([TUE], { open: '09:00', close: '17:30', last: '16:30' }) },
  숭례문: { url: PALACE, on: closedOn([MON], { open: '09:00', close: '18:00', last: '17:55' }) },
  국립중앙박물관: museum,
  서대문형무소: { url: 'https://sphh.sscmc.or.kr/info/visitorinfo_01.php', on: closedOn([MON], { open: '09:30', close: '17:00', last: '16:30' }, true) },
  '서울 암사동 유적': { url: 'https://gangdong.go.kr/web/culture/contents/gdc020_010_020', on: closedOn([MON], { open: '09:30', close: '18:00', last: '17:30' }, true) },
  서울식물원: { url: 'https://botanicpark.seoul.go.kr/front/main.do', on: closedOn([MON], { open: '09:30', close: '17:00', last: '16:00' }) },
  '코엑스 아쿠아리움': { url: 'https://www.visitsealife.com/coex-seoul/en/plan-your-visit/before-you-visit/opening-hours/', on: daily('10:00', '20:00', '19:00') },
  코엑스: coex,
  '스타필드 코엑스몰': coex,
  '별마당 도서관': coex,
  N서울타워: tower,
  서울타워: tower,
  남산타워: tower,
  남산서울타워: tower,
  남산케이블카: { url: 'https://korean.visitseoul.net/attractions/%EB%82%A8%EC%82%B0%EC%BC%80%EC%9D%B4%EB%B8%94%EC%B9%B4_/35015', on: daily('10:00', '23:00') },
  서울스카이: {
    url: 'https://seoulsky.lotteworld.com/guide/hours',
    on: ({ dow, date }) => {
      const late = dow === 5 || dow === 6;
      if (['2026-12-24', '2026-12-25', '2026-12-31'].includes(date)) return { open: '10:30', close: '23:59', last: '22:59' };
      if (date < NEW_YEAR) return { open: '10:30', close: late ? '23:00' : '22:00', last: late ? '22:00' : '21:00' };
      return { open: '10:00', close: late ? '22:00' : '21:00', last: late ? '21:00' : '20:00' };
    },
  },
  '롯데월드 어드벤처': {
    url: 'https://adventure.lotteworld.com/usage-guide/service/closed',
    until: '2026-12-31',
    on: ({ date }) => (date >= '2026-12-26' ? { open: '10:00', close: '22:00', last: '21:00' } : { open: '10:00', close: '21:00', last: '20:00' }),
  },
  '더현대 서울': { url: 'https://www.ehyundai.com/newPortal/DP/FG/FG000000_V.do?branchCd=B00148100', on: daily('10:30', '20:00') },
  'DDP(동대문디자인플라자)': { url: 'https://ddp.or.kr/', on: closedOn([], { open: '10:00', close: '20:00' }, true) },
  서울대공원: zoo,
  서울동물원: zoo,
  어린이대공원: { url: 'https://www.sisul.or.kr/open_content/childrenpark/index.jsp', on: daily('05:00', '22:00') },
  월드컵공원: worldcup,
  하늘공원: worldcup,
  노을공원: worldcup,
  북촌한옥마을: { url: 'https://news.seoul.go.kr/culture/archives/526017', on: daily('10:00', '17:00') },
  '광장(전통)시장': { url: 'https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=106345', on: daily('09:00', '23:00') },
  '반포대교 달빛무지개분수': { url: 'https://hangang.seoul.go.kr/www/contents/856.do?mid=849', on: () => undefined },
  '광화문 마켓': { url: WINTER, on: ({ date, dow }) => (date > '2027-01-10' ? undefined : { open: '17:30', close: dow === 5 || dow === 6 ? '22:30' : '22:00' }) },
  '서울라이트 광화문': { url: WINTER, on: ({ date }) => (date > '2027-01-10' ? undefined : { open: '18:00', close: '23:00', last: '22:30' }) },
};
/** 같은 곳의 다른 이름 */
const ALSO: Record<string, string> = {
  서대문형무소역사관: '서대문형무소', '암사동 유적': '서울 암사동 유적', 롯데월드: '롯데월드 어드벤처', 더현대: '더현대 서울', '여의도 더현대 서울': '더현대 서울',
  DDP: 'DDP(동대문디자인플라자)', 동대문디자인플라자: 'DDP(동대문디자인플라자)', 북촌: '북촌한옥마을', 광장시장: '광장(전통)시장', '국립중앙박물관·용산가족공원': '국립중앙박물관',
  '창덕궁·종묘': '창덕궁', '서울식물원·마곡나루역': '서울식물원',
};
/** 문이나 여는 시간이 있지만 공식 시간을 확인하지 못한 곳 */
const UNSURE = [
  '봉은사', '세빛섬', '서울랜드', '고척돔', '고척스카이돔', '잠실종합운동장', '잠실야구장', '타임스퀘어', '영등포 타임스퀘어', '남대문시장',
  '청량리 제기동 일대 전통시장', '청량리 전통시장', '경동시장', '청량리시장', '서울숲', '서울숲공원', '올림픽공원', '노들섬', '이태원 앤틱가구거리',
].map(flat);

const NOTES: Record<string, string> = {
  북촌한옥마을: '일부 골목은 이때만 관광객이 들어갈 수 있어요',
  'DDP(동대문디자인플라자)': '건물 바깥은 늘 볼 수 있어요',
  '더현대 서울': '쉬는 날은 누리집에서 확인하세요',
  종묘: '월·목·금요일은 정해진 시각에 해설과 함께 들어가요',
  '광장(전통)시장': '먹자골목 시간이에요',
  서울식물원: '온실과 주제정원 시간이에요',
};

const byFlat = new Map([...Object.keys(RULES).map((k) => [flat(k), k] as const), ...Object.entries(ALSO).map(([a, k]) => [flat(a), k] as const)]);
/** 여는 시간을 아는 이름 모두 */
export const DOOR_NAMES = [...Object.keys(RULES), ...Object.keys(ALSO)];
const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
const HOUR = 3600e3;

/** open 열림, closed 닫힘, unsure 확인 못 함, free 문이 없는 거리나 공원 */
export type Doors = { state: 'open' | 'closed' | 'unsure' | 'free'; hours?: Hours; /** 그날 쉰다 */ dayOff?: boolean; url?: string; note?: string };

/** 그 시각에 가도 되는지. 들어가서 한 시간은 볼 수 있어야 열려 있다고 한다. */
export function doorsAt(name: string, at: number): Doors {
  const key = byFlat.get(flat(name));
  if (!key) return { state: UNSURE.includes(flat(name)) ? 'unsure' : 'free' };
  const rule = RULES[key];
  const kst = new Date(at + 9 * HOUR);
  const date = kst.toISOString().slice(0, 10);
  if (date > (rule.until ?? UNTIL)) return { state: 'unsure', url: rule.url };
  const hours = rule.on({ date, dow: kst.getUTCDay() });
  if (!hours) return { state: 'closed', dayOff: true, url: rule.url };
  const now = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  const last = Math.min(minutes(hours.close) - 60, hours.last ? minutes(hours.last) - 1 : Infinity);
  return { state: now >= minutes(hours.open) && now <= last ? 'open' : 'closed', hours, url: rule.url, note: NOTES[key] };
}

/** 여는 시간을 모르는 곳은 낮(오전 10시~오후 4시)에만 권한다. */
export const riskyAt = (name: string, at: number) => {
  const h = new Date(at + 9 * HOUR).getUTCHours();
  return doorsAt(name, at).state === 'unsure' && (h < 10 || h > 16);
};

/** 그 시각에 가자고 권해도 되는지 */
export const goodToGo = (name: string, at: number) => doorsAt(name, at).state !== 'closed' && !riskyAt(name, at);

/** "09:30~17:30, 입장은 17:00까지" */
export function sayHours({ state, hours, dayOff }: Doors) {
  if (state === 'free') return undefined;
  if (state === 'unsure') return '여는 시간은 확인하지 못했어요';
  if (dayOff || !hours) return '이날은 쉬어요';
  return `${hours.open}~${hours.close}${hours.last ? `, 입장은 ${hours.last}까지` : ''}`;
}
