'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Air } from '../lib/air.ts';
import { about, clock, crowdAt, hour, people, shortHour } from '../lib/crowd.ts';
import type { Article } from '../lib/issue.ts';
import { josa, tellAi } from '../lib/paper.ts';
import { stepsOf } from '../lib/stage.ts';
import { useMeetings } from './promises.ts';
import { Picture } from './Picture.tsx';
import { Said } from './Said.tsx';
import { Share } from './Share.tsx';

const LEVEL_CLASS = { 여유: 'l0', 보통: 'l1', '약간 붐빔': 'l2', 붐빔: 'l3' } as const;
const pathOf = (a: Article) => `/fix/${encodeURIComponent(a.slug)}`;

/** 짧은 기사로 먼저 싣는 수. 나머지는 한 줄 제목으로 싣는다. */
const SHORTS = 2;

/** 정정 기사들. 제목을 누르면 그 기사가 맨 앞으로 온다. */
export function Paper({ articles, first, air }: { articles: Article[]; /** 맨 앞에 실을 곳 */ first: string; /** 맨 앞 기사의 지금 먼지와 날씨 */ air?: Air }) {
  const [slug, setSlug] = useState(first);
  const top = useRef<HTMLDivElement>(null);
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
      <div className="front" ref={top} tabIndex={-1}><Lead key={lead.slug} a={lead} air={lead.slug === first ? air : undefined} /></div>
      <div className="inside">
        {wrong.length > 0 && (
          <section>
            <h2 className="hidden">다른 정정 기사</h2>
            <ul className="shorts">
              {wrong.slice(0, SHORTS).map((a) => <li key={a.slug}><Headline a={a} onShow={show} /><p>{a.ai}의 말과 달리, 많을 때는 최대 {people(a.report.peak.max)}입니다.</p><Source a={a} /></li>)}
            </ul>
            <ul className="briefs">{wrong.slice(SHORTS).map((a) => <li key={a.slug}><Headline a={a} onShow={show} /><Source a={a} /></li>)}</ul>
          </section>
        )}
        {right.length > 0 && (
          <section className="kept-true">
            <h2>고칠 것이 없는 말</h2>
            <p>앞으로 {right[0].crowd.forecast.length}시간 가운데 갈 수 있는 때는 모두 여유롭습니다.</p>
            <ul className="briefs">{right.map((a) => <li key={a.slug}><button type="button" onClick={() => show(a.slug)}><b>{a.name}</b> “{a.claim}”</button>{a.area && <p>{a.area} 전체의 사람 수로 봤습니다.</p>}<Source a={a} /></li>)}</ul>
          </section>
        )}
      </div>
    </>
  );
}

const Headline = ({ a, onShow }: { a: Article; onShow: (slug: string) => void }) => (
  <h3><button type="button" onClick={() => onShow(a.slug)}>{a.name} <del>“{a.claim}”</del> <ins>{a.report.turn}</ins></button></h3>
);

const Source = ({ a }: { a: Article }) => <p className="from"><a className="src" href={a.questionUrl}>GenRank.com “{a.source}”</a> <span className="wk">({a.week})</span></p>;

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
      setTold('복사했어요. 쓰는 AI에게 붙여 넣으세요');
    } catch {
      setTold('복사하지 못했어요');
    }
  };
  const then = r.calm === undefined ? undefined : crowdAt(crowd, r.calm)!;

  return (
    <article className="lead-story">
      <h2>
        {r.kind === 'keep' ? <>{josa(a.name, '은', '는')} <span>“{a.claim}”</span></> : <>{josa(a.name, '은', '는')} <del>“{a.claim}”</del></>}
        {r.kind === 'keep' ? <span>{r.turn}</span> : <ins>{r.turn}</ins>}
      </h2>
      <div className="copy">
        <p>“{a.asked}”라는 질문에 {a.ai}의 답은 이랬습니다. “<Said scene={{ text: a.text, word: a.claim }} />”</p>
        <p>{r.body}{a.area && ` 사람 수는 ${a.area} 전체의 값입니다.`}</p>
        <p className="from">출처: <a className="src" href={a.questionUrl}>GenRank.com “{a.source}” 질문</a> <span className="wk">({a.week})</span>{a.entityUrl && <>, <a className="src" href={a.entityUrl}>{a.name} 더 보기</a></>}</p>
      </div>
      <div className="proof">
        <p aria-live="polite"><b>{at === null ? `지금 (${clock(crowd.at)})` : `${hour(at)} 예측`}</b> {about(value)}, {value.level}</p>
        {steps.length > 1 && (
          <div className="bars mini" role="group" aria-label="시각 고르기">
            {steps.map((s, i) => {
              const v = crowdAt(crowd, s)!;
              return (
                <button key={i} type="button" aria-pressed={s === at} onClick={() => setAt(s)} aria-label={`${s === null ? '지금' : hour(s)} ${about(v)}, ${v.level}`}>
                  <span className={LEVEL_CLASS[v.level]} style={{ height: `${Math.max(6, (v.max / top) * 100)}%` }} />
                  <small>{s === null ? '지금' : i % 3 === 0 ? shortHour(s) : ''}</small>
                </button>
              );
            })}
          </div>
        )}
        {air?.at && (
          <p className="sky">
            {air.temp !== undefined && <>날씨 <b>{air.temp}도</b>{air.rain && <>, {air.rain === '없음' ? '비나 눈 안 옴' : air.rain}</>}. </>}
            {air.dust && <>미세먼지 <b>{air.dust.label}</b> {air.dust.value}. </>}{air.fine && <>초미세먼지 <b>{air.fine.label}</b> {air.fine.value}. </>}({air.at})
          </p>
        )}
      </div>
      <div className="actions">
        <Share path={pathOf(a)} text={r.kind === 'keep' ? `AI가 ${josa(a.name, '을', '를')} 두고 “${a.claim}”라던데, 서울시 자료로도 여유롭대.` : `[오늘의 정정] ${a.name}, AI는 “${a.claim}”라고 했는데 ${r.turn}. 많을 때 최대 ${people(r.peak.max)}. (서울시 자료)`}>이 기사 보내기</Share>
        {then && (
          <a
            href={`/alarm/${encodeURIComponent(a.slug)}?at=${r.calm}`} download="plan.ics" aria-label={`여유로운 ${hour(r.calm!)}의 1시간 전 알림 받기`}
            onClick={() => { if (!meetings.has(a.slug, r.calm!)) meetings.toggle({ slug: a.slug, name: a.name, at: r.calm!, seen: then.min || then.max, level: then.level }); }}
          >
            {meetings.has(a.slug, r.calm!) ? '알림 받았어요' : `${hour(r.calm!)} 알림`}
          </a>
        )}
      </div>
      <ul className="also">
        <li><button type="button" onClick={tell}>{told || 'AI에게 붙여 넣을 말 복사'}</button></li>
        <li><Picture src={`${pathOf(a)}/card`} /></li>
        <li><Link href={`/place/${encodeURIComponent(a.slug)}`} prefetch={false}>날씨와 먼지 자세히</Link></li>
      </ul>
    </article>
  );
}
