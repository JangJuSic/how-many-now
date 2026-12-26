'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { skyAt, type Air } from '../lib/air.ts';
import { about, clock, crowdAt, hour, people, shortHour } from '../lib/crowd.ts';
import type { Article } from '../lib/issue.ts';
import { clip, josa, tellAi } from '../lib/paper.ts';
import { stepsOf } from '../lib/stage.ts';
import { useMeetings } from './promises.ts';
import { Picture } from './Picture.tsx';
import { Share } from './Share.tsx';
import { SkyMark } from './SkyMark.tsx';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;
const pathOf = (a: Article) => `/fix/${encodeURIComponent(a.slug)}`;

/** 짧은 기사로 먼저 싣는 수. 나머지는 한 줄 제목으로 싣는다. */
const SHORTS = 2;

/** 정정 기사들. 제목을 누르면 그 기사가 맨 앞으로 온다. */
export function Paper({ articles, first, air, route }: { articles: Article[]; /** 맨 앞에 실을 곳 */ first: string; /** 맨 앞 기사의 지금 먼지와 날씨 */ air?: Air; /** 세 곳을 도는 순서. 머리기사 바로 다음에 둔다. */ route?: ReactNode }) {
  const [slug, setSlug] = useState(first);
  const top = useRef<HTMLDivElement>(null);
  const spots = useRef<HTMLUListElement>(null);
  // 고른 곳이 줄 밖에 있으면 줄만 옆으로 옮긴다.
  useEffect(() => {
    const row = spots.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !on) return;
    const [box, line] = [on.getBoundingClientRect(), row.getBoundingClientRect()];
    if (box.left < line.left || box.right > line.right) row.scrollLeft += box.left - line.left - (line.width - box.width) / 2;
  }, [slug]);
  const lead = articles.find((a) => a.slug === slug) ?? articles[0];
  const show = (next: string) => {
    setSlug(next);
    top.current?.scrollIntoView({ block: 'start' });
    top.current?.focus({ preventScroll: true });
  };
  const rest = articles.filter((a) => a !== lead);
  const wrong = rest.filter((a) => a.report.kind !== 'keep');
  const right = rest.filter((a) => a.report.kind === 'keep');
  return (
    <>
      <ul className="spots" ref={spots} aria-label="장소 고르기">
        {articles.map((a) => <li key={a.slug}><button type="button" aria-pressed={a === lead} onClick={() => setSlug(a.slug)}>{a.name}</button></li>)}
      </ul>
      <div className="front" ref={top} tabIndex={-1}><Lead key={lead.slug} a={lead} air={lead.slug === first ? air : undefined} /></div>
      <div className="route" id="route">{route}</div>
      <div className="inside">
        {wrong.length > 0 && (
          <section>
            <h2 className="hidden">다른 정정 기사</h2>
            <ul className="shorts">
              {wrong.slice(0, SHORTS).map((a) => <li key={a.slug}><Headline a={a} onShow={show} /><p>최대 {people(a.report.peak.max)}</p><Source a={a} /></li>)}
            </ul>
            <ul className="briefs">{wrong.slice(SHORTS).map((a) => <li key={a.slug}><Headline a={a} onShow={show} /><Source a={a} /></li>)}</ul>
          </section>
        )}
        {right.length > 0 && (
          <section className="kept-true">
            <h2>고칠 것이 없는 말</h2>
            <ul className="briefs">{right.map((a) => <li key={a.slug}><button type="button" onClick={() => show(a.slug)}><b>{a.name}</b> “{a.claim}”</button><Source a={a} /></li>)}</ul>
          </section>
        )}
      </div>
    </>
  );
}

const Headline = ({ a, onShow }: { a: Article; onShow: (slug: string) => void }) => (
  <h3><button type="button" onClick={() => onShow(a.slug)}>{a.name} <del>“{a.claim}”</del> <ins>{a.report.turn}</ins></button></h3>
);

const Source = ({ a }: { a: Article }) => <p className="from"><a className="src" href={a.questionUrl}>GenRank “{a.source}”</a></p>;

function Lead({ a, air: given }: { a: Article; air?: Air }) {
  const { report: r, crowd } = a;
  const steps = stepsOf(crowd);
  const [at, setAt] = useState(r.worst);
  const [told, setTold] = useState('');
  const [air, setAir] = useState(given);
  const meetings = useMeetings();
  const value = crowdAt(crowd, at)!;
  const top = Math.max(...steps.map((s) => crowdAt(crowd, s)!.max), 1);

  useEffect(() => {
    if (given?.at) return;
    let gone = false;
    fetch(`/air/${encodeURIComponent(a.slug)}`).then((res) => res.json()).then((next: Air) => { if (!gone) setAir(next); }).catch(() => {
      // 못 받으면 날씨 줄만 비운다. 기사는 그대로 보인다.
    });
    return () => { gone = true; };
  }, [a.slug, given]);

  const tell = async () => {
    const url = new URL(pathOf(a), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(tellAi({ ...a, turn: r.turn, peak: r.peak, url }));
      setTold('복사했어요. AI에게 붙여 넣으세요');
    } catch {
      setTold('복사하지 못했어요');
    }
  };
  const sky = skyAt(air, at, crowd.at);
  const bestSky = r.best === undefined ? undefined : skyAt(air, r.best, crowd.at);
  // 비나 눈은 방금 잰 값을, 하늘은 한 시간 안의 예보를 쓴다.
  const nowSky = air?.rain && air.rain !== '없음' ? air.rain : skyAt(air, null, crowd.at)?.sky;
  const quote = clip(a.text, a.claim);
  // 지금이 가장 좋으면 알림은 필요 없다.
  const go = r.best ?? undefined;
  const then = go === undefined ? undefined : crowdAt(crowd, go)!;

  return (
    <article className="lead-story">
      <h2>
        {r.kind === 'keep' ? <>{josa(a.name, '은', '는')} <span>“{a.claim}”</span></> : <>{josa(a.name, '은', '는')} <del>“{a.claim}”</del></>}
        {r.kind === 'keep' ? <span>{r.turn}</span> : <ins>{r.turn}</ins>}
      </h2>
      <p className="quote"><b>{a.ai}</b> “{quote.before}<mark>{a.claim}</mark>{quote.tail && !quote.tail.startsWith('…') ? ' ' : ''}{quote.tail}”</p>
      <p className="from">출처: <a className="src" href={a.questionUrl}>GenRank.com “{a.source}” 질문</a> <span className="wk">({a.week})</span></p>
      <div className="proof">
        <dl aria-live="polite">
          <div><dt>{at === null ? '지금' : '예측'}</dt><dd>{at === null ? clock(crowd.at) : hour(at)}</dd></div>
          <div><dt>{value.level}</dt><dd>{people(value.max)}</dd></div>
          <div><dt>날씨</dt><dd>{sky ? <><SkyMark sky={sky.sky} /> {sky.sky} <small>{sky.temp}도</small></> : air ? '모름' : '…'}</dd></div>
        </dl>
        {steps.length > 1 && (
          <div className="bars mini" role="group" aria-label="시각 고르기">
            {steps.map((s, i) => {
              const v = crowdAt(crowd, s)!;
              const w = skyAt(air, s, crowd.at);
              return (
                <button key={i} type="button" aria-pressed={s === at} onClick={() => setAt(s)} aria-label={`${s === null ? '지금' : hour(s)} ${about(v)}, ${v.level}${w ? `, ${w.sky}` : ''}`}>
                  <span className={LEVEL_CLASS[v.level]} style={{ height: `${Math.max(6, (v.max / top) * 100)}%` }} />
                  <small>{s === null ? '지금' : i % 3 === 0 ? shortHour(s) : ''}</small>
                  <em>{w && <SkyMark sky={w.sky} />}</em>
                </button>
              );
            })}
          </div>
        )}
        <p className="free">
          <b>가기 좋은 때</b> {r.best === undefined ? `${crowd.forecast.length}시간 안에는 없음` : r.best === null ? '지금' : <>{hour(r.best)}{bestSky && <>, <SkyMark sky={bestSky.sky} /> {bestSky.sky} {bestSky.temp}도</>}</>}
        </p>
        {air?.at && (
          <dl className="now-air">
            <div><dt>지금 날씨</dt><dd>{nowSky && <><SkyMark sky={nowSky} /> {nowSky} </>}{air.temp !== undefined && <small>{Math.round(air.temp)}도</small>}</dd></div>
            <div><dt>미세먼지</dt><dd>{air.dust ? <>{air.dust.label} <small>{air.dust.value}</small></> : '모름'}</dd></div>
            <div><dt>초미세먼지</dt><dd>{air.fine ? <>{air.fine.label} <small>{air.fine.value}</small></> : '모름'}</dd></div>
          </dl>
        )}
      </div>
      <div className="actions">
        <Share path={pathOf(a)} text={r.kind === 'keep' ? `AI가 ${josa(a.name, '을', '를')} 두고 “${a.claim}”라던데, 서울시 자료로도 여유롭대.` : `[오늘의 정정] ${a.name}, AI는 “${a.claim}”라고 했는데 ${r.turn}. 많을 때 최대 ${people(r.peak.max)}. (서울시 자료)`}>이 기사 보내기</Share>
        {then && (
          <a
            href={`/alarm/${encodeURIComponent(a.slug)}?at=${go}`} download="plan.ics" aria-label={`여유로운 ${hour(go!)}의 1시간 전 알림 받기`}
            onClick={() => { if (!meetings.has(a.slug, go!)) meetings.toggle({ slug: a.slug, name: a.name, at: go!, seen: then.min || then.max, level: then.level }); }}
          >
            {meetings.has(a.slug, go!) ? '알림 받았어요' : `${hour(go!)} 알림`}
          </a>
        )}
      </div>
      <ul className="also">
        <li><button type="button" onClick={tell}>{told || 'AI에게 알려 주기'}</button></li>
        <li><a href="#route">1·2·3 이동 순서</a></li>
        <li><Picture src={`${pathOf(a)}/card`} /></li>
        <li><Link href={`/place/${encodeURIComponent(a.slug)}`} prefetch={false}>장소 자세히</Link></li>
      </ul>
      <details className="fold">
        <summary>AI의 답과 사람 수 기준</summary>
        <p>질문: “{a.asked}”<br />{a.ai}의 답: “{a.text}”{a.entityUrl && <> <a className="src" href={a.entityUrl}>GenRank.com에서 {a.name} 더 보기</a></>}</p>
        <p>사람 수는 {a.area ?? a.name} 전체의 추정값 가운데 큰 쪽이고, 날씨는 서울시 자료에 실린 시각별 예보예요.{air?.at && ` 먼지는 ${air.at}에 잰 값이에요.`} 지금 하늘은 한 시간 안의 예보로 봐요.</p>
      </details>
    </article>
  );
}
