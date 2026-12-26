import { ImageResponse } from 'next/og';
import { about, clock, hour, type Crowd, type Level, type Range } from './crowd.ts';
import { fonts } from './og.tsx';
import type { Said } from './answers.ts';
import type { Place } from './places.ts';
import { missingIn } from './cover.ts';
import { shortName } from './search.ts';
import { claimIn, figures, SLOTS_AT, standing, unitFor } from './stage.ts';

const SIZE = { width: 1080, height: 1080 };
const STAGE = { top: 250, height: 500 };
const TONES = ['#85a5d1', '#b4c9e6', '#85a5d1', '#5277b0', '#b4c9e6'];

type Props = { place: Place; quote: Said; crowd: Crowd; value: Range & { level: Level }; at: number | null };

export async function cardImage({ place, quote, crowd, value, at }: Props) {
  const here = standing(value.level, figures(value, unitFor(crowd)));
  const missing = missingIn(value);
  const claim = claimIn(quote.text, quote.word);
  const name = shortName(place);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#fff', color: '#1b2430', position: 'relative', display: 'flex', flexDirection: 'column', fontFamily: 'Latin, Korean', fontWeight: 900, wordBreak: 'keep-all' }}>
        <div style={{ position: 'absolute', left: 64, top: 56, width: 952, fontSize: 60, lineHeight: 1.35, display: 'flex', flexDirection: 'column' }}>
          <span>{quote.spot ?? name}</span>
          <span>{`AI는 “${claim}”라고 썼어요`}</span>
        </div>
        <div style={{ position: 'absolute', left: 64, top: STAGE.top, width: 952, height: STAGE.height, borderTop: '5px solid #1b2430', borderBottom: '5px solid #1b2430', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: Math.min(230, 900 / claim.length), letterSpacing: '-0.04em' }}>{claim}</div>
          {SLOTS_AT.map((s, i) => here.has(i) && (
            <div key={i} style={{ position: 'absolute', left: (s.x / 100) * 952 - 33, top: (s.y / 100) * STAGE.height - 46, width: 66, height: 92, display: 'flex' }}>
              <div style={{ position: 'absolute', left: 3, top: 38, width: 60, height: 54, borderRadius: '30px 30px 14px 14px', background: TONES[i % 5], border: '3px solid #fff' }} />
              <div style={{ position: 'absolute', left: 12, top: 0, width: 42, height: 42, borderRadius: 42, background: TONES[i % 5], border: '3px solid #fff' }} />
            </div>
          ))}
          {missing && <div style={{ position: 'absolute', left: 40, top: 40, padding: '6px 26px 12px', borderRadius: 14, background: '#5277b0', color: '#fff', border: '5px solid #fff', fontSize: 78, letterSpacing: '-0.04em', transform: 'rotate(-3deg)' }}>{missing}</div>}
        </div>
        <div style={{ position: 'absolute', left: 64, top: 784, fontSize: 66, letterSpacing: '-0.02em' }}>{`${at === null ? `${clock(crowd.at)}에` : `${hour(at)} 예측`} ${about(value)}`}</div>
        <div style={{ position: 'absolute', left: 64, top: 872, fontSize: 42 }}>{`서울시 단계로 ‘${value.level}’${quote.spot ? `, ${name} 일대` : ''}`}</div>
        <div style={{ position: 'absolute', left: 64, top: 954, width: 952, fontSize: 27, lineHeight: 1.45, color: '#5f6b7c', display: 'flex', flexDirection: 'column' }}>
          <span>지금 가도 될까? how-many-now.vercel.app</span>
          <span>{`AI 문장 출처: GenRank.com, 사람 수 출처: 서울시 (${clock(crowd.at)}에 잰 자료)`}</span>
        </div>
      </div>
    ),
    { ...SIZE, fonts: await fonts(), headers: { 'Cache-Control': 'public, max-age=300' } },
  );
}
