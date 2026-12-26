import { PLACES, type Place } from './places.ts';
import { flat, shortName, slugOf } from './search.ts';

/** 화면에서 고르는 장소. 서울시가 사람 수를 재는 121곳과 그 안의 이름난 20곳이다. */
export type Spot = {
  name: string;
  /** 사람 수를 재는 구역의 주소 */
  slug: string;
  /** 이름이 구역의 한 부분일 때 구역 이름. 값은 구역 전체의 것이라고 화면에 밝힌다. */
  zone?: string;
  kind: Kind;
  /** 여는 시간을 찾을 때 쓰는 이름 */
  door: string;
  /** 같은 곳의 다른 이름. 검색에 쓴다. */
  also: string[];
};

export const KINDS = ['고궁·유적', '공원', '거리·시장', '역 주변'] as const;
export type Kind = (typeof KINDS)[number];

const KIND: Record<string, Kind> = { 발달상권: '거리·시장', 관광특구: '거리·시장', 인구밀집지역: '역 주변', 공원: '공원', '고궁·문화유산': '고궁·유적' };
/** 서울시의 갈래와 실제로 가는 곳이 다른 구역 */
const KIND_OF: Record<string, Kind> = {
  '서울식물원·마곡나루역': '공원', 숭례문: '고궁·유적', '시의회 앞': '거리·시장',
  서대문형무소: '고궁·유적', 덕수궁: '고궁·유적', 하늘공원: '공원', 노을공원: '공원', 서울동물원: '공원', 세빛섬: '공원',
};
/** 공식 이름이 긴 구역을 부르는 이름 */
const NAME: Record<string, string> = {
  '국립중앙박물관·용산가족공원': '국립중앙박물관', '서울식물원·마곡나루역': '서울식물원', '덕수궁길·정동길': '덕수궁길', 'DDP(동대문디자인플라자)': 'DDP',
  '광장(전통)시장': '광장시장', '잠실롯데타워·석촌호수': '석촌호수', '서리풀공원·몽마르뜨공원': '서리풀공원', '청량리 제기동 일대 전통시장': '청량리 전통시장',
  '오목교역·목동운동장': '오목교역', '신논현역·논현역': '신논현역', '총신대입구(이수)역': '총신대입구역', '창동 신경제 중심지': '창동', '해방촌·경리단길': '해방촌',
  '송리단길·호수단길': '송리단길', '서울 암사동 유적': '암사동 유적', 'DMC(디지털미디어시티)': 'DMC', '이태원 앤틱가구거리': '앤틱가구거리', 압구정로데오거리: '압구정로데오',
  '강남 MICE 관광특구': '강남 MICE',
};
/** 구역 안에서 따로 고를 수 있는 곳 */
const INSIDE: Record<string, string[]> = {
  '강남 MICE 관광특구': ['코엑스', '별마당 도서관', '코엑스 아쿠아리움', '봉은사'], 남산공원: ['N서울타워', '남산케이블카'], 반포한강공원: ['세빛섬'],
  서대문독립공원: ['서대문형무소'], 서울대공원: ['서울동물원', '서울랜드'], 여의도: ['더현대 서울'], 월드컵공원: ['하늘공원', '노을공원'],
  '잠실 관광특구': ['롯데월드'], '잠실롯데타워·석촌호수': ['서울스카이'], 잠실종합운동장: ['잠실야구장'], '창덕궁·종묘': ['서순라길'],
  '청량리 제기동 일대 전통시장': ['경동시장'], 혜화역: ['대학로'], '광화문·덕수궁': ['덕수궁'],
};
const ALSO: Record<string, string[]> = {
  N서울타워: ['서울타워', '남산타워', '남산서울타워'], 서대문형무소: ['서대문형무소역사관'], 코엑스: ['스타필드 코엑스몰'],
  롯데월드: ['롯데월드 어드벤처'], '더현대 서울': ['더현대', '여의도 더현대 서울'], 덕수궁길: ['덕수궁 돌담길', '정동길'],
};

/** 구역 이름의 한쪽만 부르는 곳인지. 이태원 관광특구를 이태원이라 부르는 것은 같은 곳으로 본다. */
const partial = (place: Place, name: string) => place.name !== name && place.name.includes('·') && place.kind !== '고궁·문화유산' && place.kind !== '관광특구';

export const SPOTS: Spot[] = PLACES.flatMap((place): Spot[] => {
  const slug = slugOf(place);
  const name = NAME[place.name] ?? shortName(place).replace(' 관광특구', '').replace(' ·', '·');
  const inside = INSIDE[place.name] ?? [];
  const taken = inside.flatMap((i) => [i, ...(ALSO[i] ?? [])]);
  return [
    { name, slug, zone: partial(place, name) ? place.name : undefined, kind: KIND_OF[place.name] ?? KIND[place.kind], door: place.name, also: [place.name, ...place.aliases, ...(ALSO[name] ?? []), ...place.inside.filter((n) => !taken.includes(n))] },
    ...inside.map((i): Spot => ({ name: i, slug, zone: name, kind: KIND_OF[i] ?? '거리·시장', door: i, also: ALSO[i] ?? [] })),
  ];
}).sort((a, b) => Number(a.kind === '역 주변') - Number(b.kind === '역 주변') || a.name.localeCompare(b.name, 'ko'));

const BY_NAME = new Map(SPOTS.map((s) => [s.name, s]));
export const spotOf = (name: string) => BY_NAME.get(name);

/** 주소에 쓴 이름이나 구역 주소로 찾는다. 구역 주소면 그 구역을 대표하는 곳이다. */
export const spotByPath = (path: string) => SPOTS.find((s) => flat(s.name) === flat(path)) ?? SPOTS.find((s) => s.slug === path && s.door !== s.name) ?? SPOTS.find((s) => s.slug === path);
export const pathOf = (spot: Spot) => `/fix/${encodeURIComponent(spot.name.replace(/\s+/g, '-'))}`;

/** AI가 말한 곳. 구역의 다른 부분을 말한 문장은 이곳의 말로 쓰지 않는다. */
export function spotSaid(s: { place: string; said: string; spot?: string }): Spot | undefined {
  const names = [s.spot, s.said].flatMap((n) => (n ? [flat(n)] : []));
  const slug = PLACES.find((p) => p.name === s.place);
  const here = SPOTS.filter((x) => slug && x.slug === slugOf(slug));
  return here.find((x) => names.includes(flat(x.name)))
    ?? here.find((x) => (ALSO[x.name] ?? []).some((n) => names.includes(flat(n))))
    ?? (s.spot ? undefined : here.find((x) => !x.zone));
}

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const consonants = (text: string) => [...text].map((c) => {
  const code = c.charCodeAt(0) - 0xac00;
  return code >= 0 && code < 11172 ? CHO[Math.floor(code / 588)] : c;
}).join('');
const loose = (text: string) => text.normalize('NFD');
const INDEX = SPOTS.map((spot) => ({
  spot, name: flat(spot.name), first: consonants(flat(spot.name)), also: [...spot.also, spot.zone ?? ''].flatMap((n) => [n, ...n.split(/[\s·]+/)]).map(flat).filter(Boolean),
}));

/**
 * 이름, 다른 이름, 첫소리("ㄱㅂㄱ")로 찾는다. 잘 맞는 것부터, 같으면 짧은 이름부터다.
 * 한글을 치는 도중("강ㄴ", "경보")에도 찾도록 끝에 홀로 남은 자음은 떼고, 글자를 풀어서 앞부분을 견준다.
 */
export function findSpots(query: string): Spot[] {
  const typed = flat(query);
  const q = /[가-힣a-z0-9]/.test(typed) ? typed.replace(/[ㄱ-ㅎ]+$/, '') : typed;
  if (!q) return [];
  const score = ({ name, first, also }: (typeof INDEX)[number]) => {
    if (/^[ㄱ-ㅎ]+$/.test(q)) return first.startsWith(q) ? 0 : first.includes(q) ? 1 : 9;
    if (name === q) return 0;
    if (name.startsWith(q)) return 1;
    if (loose(name).startsWith(loose(q))) return 2;
    if (also.includes(q)) return 3;
    if (name.includes(q)) return 4;
    return also.some((n) => n.includes(q) || loose(n).startsWith(loose(q))) ? 5 : 9;
  };
  return INDEX.map((x) => ({ x, n: score(x) })).filter((r) => r.n < 9)
    .sort((a, b) => a.n - b.n || a.x.name.length - b.x.name.length)
    .map((r) => r.x.spot);
}
