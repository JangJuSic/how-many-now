import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const OG_SIZE = { width: 1200, height: 630 };

/** 공유 그림에는 숫자를 넣지 않는다. 그림은 오래 남아서 금방 틀린 값이 된다. */
export async function ogImage(top: string, bottom: string) {
  const font = (file: string) => readFile(join(process.cwd(), 'assets', file));
  const [korean, latin] = await Promise.all([font('gothic-a1-korean-900-normal.woff'), font('gothic-a1-latin-900-normal.woff')]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#ffd43b', color: '#17130a', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, fontFamily: 'Latin, Korean', fontWeight: 900, wordBreak: 'keep-all' }}>
        <div style={{ fontSize: 40 }}>지금 몇 명</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: top.length > 12 ? 84 : 112, lineHeight: 1.15 }}>{top}</div>
          <div style={{ fontSize: 84, lineHeight: 1.25 }}>{bottom}</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Latin', data: latin, weight: 900 },
        { name: 'Korean', data: korean, weight: 900 },
      ],
    },
  );
}
