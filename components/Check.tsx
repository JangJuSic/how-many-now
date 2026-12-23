'use client';

import Link from 'next/link';
import { useState } from 'react';
import { about, clock, type Crowd } from '../lib/crowd.ts';
import { placesIn, quietQuotes } from '../lib/quotes.ts';
import { calmHours } from './Quiet.tsx';
import { Said } from './Stage.tsx';
import { mapUrl } from './Why.tsx';

const SAMPLE = '- 서울숲: 산책하기 좋아요.\n- 서촌: 고즈넉한 한옥 골목이 매력이에요.\n- 여의도 더현대 서울: 실내라 날씨 걱정이 없어요.';

export function Check({ crowds, slugs }: { crowds: Record<string, Crowd>; slugs: Record<string, string> }) {
  const [text, setText] = useState('');
  const quotes = quietQuotes(text);
  const found = placesIn(text);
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
                        {crowd && <small>{calmHours(crowd)}</small>}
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
