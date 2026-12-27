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

/** 표지에 세우는 사람. 꾸밈이라 숫자는 붙이지 않는다. */
const PEOPLE = [{ size: 130, color: '#c3e2cd' }, { size: 165, color: '#9ccbab' }, { size: 200, color: '#73b088' }];

/** 특정한 곳을 말하지 않는 표지. 목록에서 작게 보여도 읽히게 앱 이름과 두 줄만 크게 쓴다. */
export const coverImage = async (size: { width: number; height: number }) =>
  new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#f3f9f4', color: INK, display: 'flex', flexDirection: 'column', padding: '44px 56px 40px', fontFamily: 'Latin, Korean', fontWeight: 800 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: `6px solid ${INK}`, paddingBottom: 16 }}>
          <span style={{ fontSize: 76, lineHeight: 1.1, letterSpacing: '-0.03em' }}>지금 가도 될까?</span>
          <span style={{ fontSize: 38 }}>오늘의 정정</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', position: 'relative' }}>
          <div style={{ position: 'absolute', right: 0, top: 14, display: 'flex', alignItems: 'flex-end' }}>
            {PEOPLE.map((p) => (
              <svg key={p.size} width={p.size * 0.75} height={p.size} viewBox="0 0 30 40" style={{ marginLeft: 14 }}>
                <circle cx="15" cy="9" r="7.5" fill={p.color} />
                <path d="M2 40V31c0-8 5-12 13-12s13 4 13 12v9z" fill={p.color} />
              </svg>
            ))}
          </div>
          <span style={{ fontSize: 52, lineHeight: 1.3 }}>AI가 조용하다던 그곳</span>
          <div style={{ display: 'flex', position: 'relative', alignSelf: 'flex-start' }}>
            <span style={{ fontSize: 118, lineHeight: 1.25, letterSpacing: '-0.03em' }}>“여유롭게”</span>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 74, height: 13, background: RED }} />
          </div>
          <span style={{ fontSize: 132, lineHeight: 1.25, letterSpacing: '-0.04em', color: RED }}>오늘은 붐빕니다</span>
        </div>
      </div>
    ),
    { ...size, fonts: await serif(), headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
