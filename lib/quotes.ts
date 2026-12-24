import { PLACES, type Place } from './places.ts';

/** AI가 "조용하다"는 뜻으로 쓴 말. "조용히 알려진"처럼 다른 뜻은 뺀다. */
const QUIET = /고즈넉|한적|한산하|조용(?!히 알려|한 쪽)|차분한|차분하|여유롭|여유로[운움]|붐비지 않|붐비는 곳보다|사람(?:이|도) 적/;
/** 조건을 달거나 되묻는 말, 관람 시간이 넉넉하다는 말은 그곳이 조용하다는 뜻이 아니다. */
const NOT_A_CLAIM = /[?？]|알려주시면|선호하|원하시|원하면|원한다면|원하신|원할 때|지쳤다면|^\(?출처|서울특별시|주소:|좋아하시|취향|또는 \*\*|복잡한 (?:도심|대도시)|반나절|하루 정도|시간 정도|정도 잡/;

/** "청계산 자락에", "경복궁 사이에"는 위치를 알려주는 말이라 그곳 이야기가 아니다. */
const NEAR = /^\s*(?:자락|사이|인근|근처|부근|옆|주변|맞은편|근교)/;
/** 우리가 모르는 다른 곳을 말하는 문장. "한남동은 …", "…한옥마을을 추천" */
const ELSEWHERE = /[가-힣]{2,}(?:동|마을|공원|미술관|박물관|시장|타워|도서관)(?:은|는|을|를)\s/;

/** 언제 가야 하는지까지 말한 문장 */
export const saysWhen = (text: string) => /평일|주말(?!을 보내)|이른|아침|오전|오후|저녁|밤(?:에|이|\s)|\d+\s*시(?:에|까지|부터|쯤|\s|\))|붐비는 시간/.test(text);

export type Quote = {
  /** AI가 쓴 문장. 꾸밈 기호와 출처 번호만 뗐다. */
  text: string;
  /** 조용하다는 뜻의 낱말 */
  word: string;
  place: string;
  /** 답에 쓰인 장소 이름 */
  said: string;
  /** 구역 안의 한 곳을 말했을 때 그 이름 */
  spot?: string;
};

type Name = { text: string; place: Place; spot?: string };

// 답에 쓰인 이름을 찾을 때는 긴 이름부터 본다. "광화문광장"을 "광화문"으로 읽지 않기 위해서다.
const NAMES: Name[] = PLACES.filter((p) => p.fun)
  .flatMap((place) => [
    { text: place.name, place },
    ...place.aliases.map((text) => ({ text, place })),
    ...place.inside.map((text) => ({ text, place, spot: text })),
  ])
  .sort((a, b) => b.text.length - a.text.length);

const loose = (name: string) => name.split('').map((c) => (c === ' ' ? '\\s*' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
const FINDERS = NAMES.map((name) => ({ name, re: new RegExp(`${loose(name.text)}(?!기|골|[가-힣]*(?:역|구청))`) }));

/** 글에 나온 서로 다른 장소. 찾은 이름은 지우고 이어서 찾아, 짧은 이름이 겹쳐 잡히지 않게 한다. */
export function placesIn(text: string): Name[] {
  let rest = text;
  const found: Name[] = [];
  for (const { name, re } of FINDERS) {
    if (!re.test(rest)) continue;
    rest = rest.replace(new RegExp(re.source, 'g'), '#');
    if (!found.some((f) => f.place === name.place)) found.push(name);
  }
  return found;
}

const plain = (line: string) =>
  line
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\(\s*https?:[^)]*\)|\[\d+\]/g, '')
    .replace(/\*\*|__|^#+\s*/g, '')
    .replace(/\s+/g, ' ')
    // 문장 끝에 붙은 출처 번호
    .replace(/(?<=[가-힣)])\s+\d{1,2}(?=\s*(?:\.|$))/g, '')
    .replace(/\s+\./g, '.')
    .trim();

/**
 * AI 답에서 "이 장소는 조용하다"고 쓴 문장을 찾는다.
 * 문장이나 그 문장이 딸린 항목에 서울의 장소가 꼭 하나만 있을 때만 쓴다. 헷갈리면 버린다.
 */
export function quietQuotes(answer: string): Quote[] {
  const quotes: Quote[] = [];
  let item: { indent: number; title: string; names: Name[] } | undefined;
  for (const raw of answer.split('\n')) {
    if (!raw.trim() || /^\s*\||\s\|\s/.test(raw)) {
      if (raw.trim()) item = undefined;
      continue;
    }
    const indent = raw.length - raw.trimStart().length;
    const isHeading = /^\s*#/.test(raw);
    const isBullet = /^\s*(?:[-*•]|\d+[.)])\s/.test(raw);
    const line = plain(raw.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''));
    // "장소: 설명"이면 앞쪽 제목이 주어다. 제목 없이 장소가 없는 새 항목이 나오면 앞 장소를 잊는다.
    const title = raw.match(/\*\*(.+?)\*\*/)?.[1];
    const isLabel = !!title && /이유|특징|포인트|팁|분위기|시간|방법|추천/.test(title) && !placesIn(title).length;
    const head = title && !isLabel ? title : line.match(/^(.{2,30}?)\s*[:：]\s/)?.[1];
    if (isHeading || ((isBullet || title) && !isLabel && !(item && indent > item.indent && !head))) {
      const about = head ?? line.split(/[.:]/)[0];
      item = { indent, title: about, names: placesIn(about) };
    }
    const sentences = line.split(/(?<=[.!?])\s+/);
    sentences.forEach((sentence, i) => {
      const word = sentence.match(QUIET)?.[0];
      if (!word || NOT_A_CLAIM.test(sentence) || isHeading) return;
      const own = placesIn(sentence);
      // "낙산공원: 대학로 근처에서 고즈넉한…"처럼 제목이 모르는 장소면 문장 속 이름은 주어가 아니다.
      if (own.length && head && !placesIn(head).length) return;
      if (!own.length && ELSEWHERE.test(sentence)) return;
      const names = own.length ? own : item?.names ?? [];
      if (names.length !== 1) return;
      const [name] = names;
      // "종로"는 주소로 쓰일 때가 많아("미술관 (종로)") 어느 곳을 말하는지 알 수 없다.
      if (name.text === '종로') return;
      const after = (own.length ? sentence : item!.title).split(name.text)[1];
      if (after && NEAR.test(after)) return;
      let body = i === 0 ? sentence.replace(/^(?:추천 이유|특징|이유|(?:추천 |핵심 )?포인트|분위기|팁)\s*[:：]\s*/, '') : sentence;
      // 앞머리의 "경복궁:"은 제목이라 뗀다. 장소 이름은 화면에 따로 나온다.
      const lead = head && plain(head).replace(/\s*[:：]$/, '');
      if (i === 0 && lead && body.startsWith(lead) && /^\s*[:：]/.test(body.slice(lead.length))) body = body.slice(lead.length).replace(/^\s*[:：]\s*/, '') || body;
      if (body.length < 12 || body.length > 140) return;
      quotes.push({ text: body, word, place: names[0].place.name, said: names[0].text, spot: names[0].spot });
    });
  }
  return quotes;
}
