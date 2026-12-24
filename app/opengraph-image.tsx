import { ImageResponse } from 'next/og';
import { fonts, OG_SIZE } from '../lib/og.tsx';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'AI가 조용하다던 그곳, 지금 몇 명?';

const TONES = ['#85a5d1', '#b4c9e6', '#85a5d1', '#5277b0', '#b4c9e6'];
/** 꾸밈으로 세운 사람. 실제 사람 수가 아니라서 숫자는 붙이지 않는다. */
const PEOPLE = [0, 1, 2].flatMap((row) =>
  Array.from({ length: 17 }, (_, i) => ({ left: i * 74 - 40 + (row % 2) * 36 + ((i * 7 + row * 5) % 11) * 2, top: 330 + row * 78 + ((i * 5 + row * 3) % 9) * 6, tone: TONES[(i * 3 + row) % 5] })),
);

export default async function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#fff', color: '#1b2430', position: 'relative', display: 'flex', fontFamily: 'Latin, Korean', fontWeight: 900 }}>
        <div style={{ position: 'absolute', left: 64, top: 44, fontSize: 36 }}>지금 몇 명</div>
        <div style={{ position: 'absolute', left: 60, top: 104, display: 'flex', flexDirection: 'column', fontSize: 118, lineHeight: 1.18, letterSpacing: '-0.04em' }}>
          <span>AI가 조용하다던</span>
          <span>그곳, 지금 몇 명?</span>
        </div>
        {PEOPLE.map((p, i) => (
          <div key={i} style={{ position: 'absolute', left: p.left, top: p.top, width: 96, height: 142, display: 'flex' }}>
            <div style={{ position: 'absolute', left: 0, top: 56, width: 96, height: 90, borderRadius: '48px 48px 18px 18px', background: p.tone, border: '4px solid #fff' }} />
            <div style={{ position: 'absolute', left: 17, top: 0, width: 62, height: 62, borderRadius: 62, background: p.tone, border: '4px solid #fff' }} />
          </div>
        ))}
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}
