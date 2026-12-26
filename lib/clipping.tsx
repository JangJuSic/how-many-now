import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { skyAt, type Air } from './air.ts';
import { clock, hour, people, type Crowd } from './crowd.ts';
import { dateline, josa, type Report } from './paper.ts';

const INK = '#1b1c1e';
const RED = '#b3261e';

async function serif() {
  const font = (part: string) => readFile(join(process.cwd(), 'assets', `nanum-myeongjo-${part}-800-normal.woff`));
  const [korean, latin] = await Promise.all([font('korean'), font('latin')]);
  return [{ name: 'Latin', data: latin, weight: 800 as const }, { name: 'Korean', data: korean, weight: 800 as const }];
}

type Lines = { over: string; claim: string; struck: boolean; turn: string; under?: string; foot: string };

/** 오려 낸 신문처럼 그린 그림. 날짜를 함께 찍어, 나중에 보아도 언제의 기사인지 안다. */
async function clipping(size: { width: number; height: number }, lines: Lines, date: string, maxAge: number) {
  const wide = size.width > size.height;
  const pad = wide ? 56 : 64;
  const room = size.width - pad * 2;
  const fit = (text: string, most: number) => Math.min(most, Math.floor((room / Math.max(1, text.length)) * 1.12));
  const claim = `“${lines.claim}”`;
  const big = Math.min(fit(claim, wide ? 88 : 150), fit(lines.turn, wide ? 88 : 150));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#f1f2f1', color: INK, display: 'flex', flexDirection: 'column', padding: pad, fontFamily: 'Latin, Korean', fontWeight: 800, wordBreak: 'keep-all' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: `6px solid ${INK}`, paddingBottom: 16 }}>
          <span style={{ fontSize: wide ? 58 : 76, lineHeight: 1.1 }}>오늘의 정정</span>
          <span style={{ fontSize: wide ? 28 : 32 }}>{date}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center' }}>
          <span style={{ fontSize: wide ? 50 : 72, lineHeight: 1.3 }}>{lines.over}</span>
          <div style={{ display: 'flex', position: 'relative', alignSelf: 'flex-start' }}>
            <span style={{ fontSize: big, lineHeight: 1.35 }}>{claim}</span>
            {lines.struck && <div style={{ position: 'absolute', left: 0, right: 0, top: big * 0.68, height: Math.round(big / 10), background: RED }} />}
          </div>
          <span style={{ fontSize: big, lineHeight: 1.35, color: lines.struck ? RED : INK }}>{lines.turn}</span>
          {lines.under && <span style={{ marginTop: wide ? 6 : 20, fontSize: wide ? 34 : 46, lineHeight: 1.45 }}>{lines.under}</span>}
        </div>
        <span style={{ borderTop: `2px solid ${INK}`, paddingTop: 14, fontSize: wide ? 24 : 28, lineHeight: 1.4 }}>{lines.foot}</span>
      </div>
    ),
    { ...size, fonts: await serif(), headers: { 'Cache-Control': `public, max-age=${maxAge}` } },
  );
}

type Article = { name: string; /** 사람 수를 잰 구역이 이름과 다를 때만 */ area?: string; claim: string; ai: string; report: Report; crowd: Crowd };

/** 기사 한 편의 그림 */
export const articleImage = (a: Article, size: { width: number; height: number }, air?: Air) => {
  const sky = skyAt(air, a.report.worst, a.crowd.at);
  return clipping(size, {
    over: josa(a.name, '은', '는'),
    claim: a.claim,
    struck: a.report.kind !== 'keep',
    turn: a.report.turn,
    under: `${a.report.worst === null ? '지금' : hour(a.report.worst)} 최대 ${people(a.report.peak.max)}${sky ? `, ${sky.sky} ${sky.temp}도` : ''}`,
    foot: `AI의 말: GenRank.com (${a.ai}), 사람 수와 날씨: 서울시${a.area && size.height > 700 ? `, ${a.area} 전체` : ''}, ${clock(a.crowd.at)}`,
  }, dateline(a.crowd.at), 300);
};

/** 특정한 곳을 말하지 않는 표지 */
export const coverImage = (size: { width: number; height: number }) =>
  clipping(size, { over: 'AI가 조용하다던 그곳', claim: '여유롭게', struck: true, turn: '오늘은 붐빕니다', foot: 'AI의 말: GenRank.com, 사람 수: 서울시 실시간 도시데이터' }, '지금 가도 될까?', 86400);
