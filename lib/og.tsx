import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const OG_SIZE = { width: 1200, height: 630 };

/** 공유 그림에는 숫자를 넣지 않는다. 그림은 오래 남아서 금방 틀린 값이 된다. */
// 앱 지도의 점과 같은 색. 자료가 아니라 꾸밈이라 숫자는 붙이지 않는다.
const DOTS: [number, number, number, string][] = [
  [820, 70, 150, '#b4c9e6'], [960, 40, 90, '#5277b0'], [1010, 130, 120, '#85a5d1'], [760, 40, 50, '#dbe6f5'],
  [1110, 60, 44, '#dbe6f5'], [925, 200, 56, '#dbe6f5'],
];

export async function fonts() {
  const font = (file: string) => readFile(join(process.cwd(), 'assets', file));
  const [korean, latin] = await Promise.all([font('gothic-a1-korean-900-normal.woff'), font('gothic-a1-latin-900-normal.woff')]);
  return [
    { name: 'Latin', data: latin, weight: 900 as const },
    { name: 'Korean', data: korean, weight: 900 as const },
  ];
}

export async function ogImage(top: string, bottom: string) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#fff', color: '#1b2430', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, fontFamily: 'Latin, Korean', fontWeight: 900, wordBreak: 'keep-all' }}>
        {DOTS.map(([left, top, size, color]) => (
          <div key={`${left}`} style={{ position: 'absolute', left, top, width: size, height: size, borderRadius: size, background: color }} />
        ))}
        <div style={{ fontSize: 40 }}>지금 가도 될까?</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: top.length > 12 ? 84 : 112, lineHeight: 1.15 }}>{top}</div>
          <div style={{ fontSize: 84, lineHeight: 1.25 }}>{bottom}</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: await fonts(),
    },
  );
}
