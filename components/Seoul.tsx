import { HAN_RIVER, MAP, project, SEOUL } from '../lib/map.ts';
import { mentioned } from '../lib/findings.ts';
import { genrankUrl, getPicks } from '../lib/genrank.ts';
import { QUESTIONS, type Picks, type Question } from '../lib/questions.ts';
import { placeBySlug, shortName, slugOf } from '../lib/search.ts';
import { getMap } from '../lib/seoul.ts';
import { Explorer, type Dot, type Theme } from './Explorer.tsx';

const themeOf = (q: Question, data: Picks): Theme => {
  const picks = new Map<string, Theme['picks'][number]>();
  for (const p of data.picks) {
    if (!p.match) continue;
    const slug = slugOf(p.match.place);
    if (!picks.has(slug)) picks.set(slug, { slug, name: p.match.from ?? shortName(p.match.place), ais: p.ais });
  }
  return { key: q.key, chip: q.chip, title: q.title, url: genrankUrl(q), total: data.total, picks: [...picks.values()] };
};

/** 서울 지도와 목록. 서버에서 지금 값을 채워 첫 HTML에 넣는다. */
export async function Seoul({ start }: { start?: string }) {
  const [spots, ...data] = await Promise.all([getMap(), ...QUESTIONS.map((q) => getPicks(q))]);
  const themes = QUESTIONS.flatMap((q, i) => (data[i] ? [themeOf(q, data[i])] : []));
  if (!spots.length) {
    return (
      <div className="explorer">
        <div className="wrap list">
          <h2>지금은 지도 값을 못 불러왔어요</h2>
          <p>서울시 자료가 잠깐 안 와요. 조금 뒤에 다시 열거나, 위에서 장소 이름으로 찾아 주세요.</p>
        </div>
      </div>
    );
  }
  const dots: Dot[] = spots.map((s) => {
    const place = placeBySlug(s.slug)!;
    return { slug: s.slug, name: shortName(place), ...project(place), crowd: s.crowd };
  });
  // 질문 하나라도 못 불러왔으면 "AI 답에 없다"고 말하지 않는다.
  const names = data.flatMap((d) => d?.picks.map((p) => p.name) ?? []);
  const unnamed = data.every(Boolean) ? dots.filter((d) => !mentioned(placeBySlug(d.slug)!, names)).map((d) => d.slug) : [];
  return <Explorer dots={dots} themes={themes} unnamed={unnamed} start={start} now={Date.now()} />;
}

export function SeoulWaiting() {
  return (
    <div className="explorer">
      <div className="wrap">
        <svg className="map" viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true">
          <polygon className="land" points={SEOUL} />
          <polyline className="river" points={HAN_RIVER} />
        </svg>
        <p className="waiting">지금 사람 수를 불러오고 있어요</p>
      </div>
    </div>
  );
}
