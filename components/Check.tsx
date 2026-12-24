'use client';

import Link from 'next/link';
import { useState } from 'react';
import { about, clock, crowdAt, hour, type Crowd } from '../lib/crowd.ts';
import { placesIn, quietQuotes } from '../lib/quotes.ts';
import { calmHours } from '../lib/calm.ts';
import { firstTimes, hoursOf, nearestThree } from '../lib/flow.ts';
import { partOf } from '../lib/search.ts';
import { Said } from './Said.tsx';
import { nextCalm, stepsOf } from '../lib/stage.ts';
import { Share } from './Share.tsx';
import { mapUrl } from './Why.tsx';

const SAMPLE = '- 서울숲: 산책하기 좋아요.\n- 서촌: 고즈넉한 한옥 골목이 매력이에요.\n- 여의도 더현대 서울: 실내라 날씨 걱정이 없어요.';

export function Check({ crowds, slugs }: { crowds: Record<string, Crowd>; slugs: Record<string, string> }) {
  const [text, setText] = useState('');
  const quotes = quietQuotes(text);
  const found = placesIn(text);
  // 붙여 넣은 곳 가운데 가장 먼저 여유로워지는 곳
  const best = found
    .flatMap(({ text: name, place }) => {
      const slug = slugs[place.name];
      const crowd = crowds[slug];
      const step = crowd ? nextCalm(crowd, -1, name) : -1;
      return step < 0 ? [] : [{ name, slug, step, at: stepsOf(crowd)[step], value: crowdAt(crowd, stepsOf(crowd)[step])! }];
    })
    .sort((a, b) => a.step - b.step)
    .at(0);
  // 답에 나온 순서대로 읽어, 서로 가까운 세 곳을 덜 붐비는 순서로 바꾸러 간다.
  const three = nearestThree(
    [...found]
      .sort((a, b) => text.indexOf(a.text) - text.indexOf(b.text))
      .filter((f) => crowds[slugs[f.place.name]])
      .map((f) => ({ slug: slugs[f.place.name], name: f.text, lat: f.place.lat, lng: f.place.lng, key: f.spot ?? partOf(f.place, f.text) ?? slugs[f.place.name] })),
    12,
  );
  const times = firstTimes(hoursOf(Object.values(crowds)), 14, 3);
  return (
    <div className="wrap check">
      <label htmlFor="answer">AI가 한 답</label>
      <textarea id="answer" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLE} />
      {!text && <button type="button" className="plain" onClick={() => setText(SAMPLE)}>예시로 해 보기</button>}
      <div aria-live="polite">
        {text.trim() && !found.length && <p className="fact">서울시가 사람 수를 재는 놀 곳을 찾지 못했어요. 서울 밖이거나, 값이 없는 곳이에요.</p>}
        {found.length > 0 && (
          <>
            <h2>서울 {found.length}곳을 찾았어요</h2>
            <p className="more">서울시가 사람 수를 재지 않는 곳은 여기에 나오지 않아요.</p>
            {best && (
              <>
                <p className="fact">이 중에서는 <b>{best.name}</b>{/[가-힣]$/.test(best.name) && (best.name.charCodeAt(best.name.length - 1) - 0xac00) % 28 ? '이' : '가'} {best.at === null ? '지금' : hour(best.at)} 여유로워요. {about(best.value)}{best.at !== null && '으로 예측해요'}.</p>
                <div className="actions">
                  <Share
                    path={`/place/${encodeURIComponent(best.slug)}${best.at === null ? '' : `?at=${best.at}`}`}
                    text={`${best.at === null ? '지금' : `${hour(best.at)}에`} ${best.name} 어때? ${about(best.value)}, 여유롭대. (${best.at === null ? '서울시 추정값' : '서울시 예측'})`}
                  >
                    여기로 가자고 보내기
                  </Share>
                </div>
              </>
            )}
            {three && times.length === 3 && (
              <p className="more order">
                <Link href={`/plan?p=${three.map((s) => encodeURIComponent(s.key)).join(',')}&t=${times.join(',')}&from=mine`} prefetch={false}>{three.map((s) => s.name).join(', ')}, 덜 붐비는 순서로 가기</Link>
              </p>
            )}
            <ul className="rows said">
              {found.map(({ text: name, place }) => {
                const crowd = crowds[slugs[place.name]];
                const quote = quotes.find((q) => q.place === place.name);
                return (
                  <li key={place.name}>
                    <Link href={`/place/${encodeURIComponent(slugs[place.name])}`} prefetch={false}>
                      <span>
                        <strong>{name}</strong>
                        {quote && <q><Said scene={quote} /></q>}
                        {crowd && <small>{calmHours(crowd, name)}</small>}
                      </span>
                      <span className="num">{crowd ? <>{about(crowd)}<small>{crowd.level}, {clock(crowd.at)}</small></> : '지금은 몇 명인지 몰라요'}</span>
                    </Link>
                    <p className="why"><a href={mapUrl(name)} target="_blank" rel="noreferrer">가는 길</a></p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
