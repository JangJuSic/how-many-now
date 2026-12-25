import { ImageResponse } from 'next/og';
import { about, clock, crowdAt, hour } from '../../../lib/crowd.ts';
import { doorsAt } from '../../../lib/doors.ts';
import { band, hoursOf, readPlan, route, type Stop } from '../../../lib/flow.ts';
import { fonts } from '../../../lib/og.tsx';
import { getCrowds, stopByKey } from '../../../lib/outing.ts';

const TONE = { 여유: '#dbe6f5', 보통: '#b4c9e6', '약간 붐빔': '#85a5d1', 붐빔: '#5277b0' } as const;
const INK = '#1b2430';
const SHUT = '#e9eaec';
const [W, H, LEFT] = [952, 560, 110];

/** 대화방에 보내는 그림. 사람 수는 주소가 아니라 서버가 가진 자료에서만 가져온다. */
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const plan = readPlan(query.get('p'), query.get('t'), Date.now());
  const stops = plan?.keys.map(stopByKey) ?? [];
  if (!plan || !stops.every((s): s is Stop => !!s)) return new Response('없는 계획이에요', { status: 404 });
  const crowds = await getCrowds();
  const mine = stops.map((s) => crowds[s.slug]);
  const hours = hoursOf(mine.filter((c) => !!c));
  const values = mine.map((c, i) => c && crowdAt(c, plan.times[i]));
  if (values.some((v) => !v)) return new Response('지금은 그림을 만들 값이 없어요', { status: 404 });
  const shut = stops.map((s, i) => doorsAt(s.name, plan.times[i]).state === 'closed');
  const row = H / hours.length;
  const y = (i: number) => row * (i + 0.5);
  const wide = (W - LEFT) / stops.length;
  const x = (i: number) => LEFT + wide * (i + 0.5);
  const spots = stops.map((_, i) => ({ x: x(i), y: y(hours.indexOf(plan.times[i])) }));
  const line = route(spots);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${
    hours.map((_, i) => `<path d="M${LEFT - 14} ${y(i)}H${W}" stroke="#d6dce6" stroke-width="2"/>`).join('')
  }${mine.map((c, i) => band(hours.map((t) => crowdAt(c, t)), x(i), y, 122).map((p) => `<path d="${p.d}" fill="${doorsAt(stops[i].name, hours[p.row]).state === 'closed' ? SHUT : TONE[p.level]}"/>`).join('')).join('')
  }<path d="${line}" fill="none" stroke="#fff" stroke-width="23" stroke-linecap="round"/><path d="${line}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>${
    spots.map((p) => `<rect x="${p.x - 32}" y="${p.y - 32}" width="64" height="64" rx="14" fill="${INK}" stroke="#fff" stroke-width="6"/>`).join('')
  }</svg>`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#fff', color: INK, position: 'relative', display: 'flex', fontFamily: 'Latin, Korean', fontWeight: 900, wordBreak: 'keep-all' }}>
        <div style={{ position: 'absolute', left: 64, top: 48, fontSize: 64, letterSpacing: '-0.03em' }}>사람들과 엇갈려 가는 순서</div>
        {stops.map((s, i) => <div key={s.key} style={{ position: 'absolute', left: 64 + LEFT + wide * i, top: 148, width: wide, display: 'flex', justifyContent: 'center', fontSize: s.name.length > 6 ? 34 : 42 }}>{s.name}</div>)}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} width={W} height={H} style={{ position: 'absolute', left: 64, top: 212 }} />
        {hours.map((t, i) => <div key={t} style={{ position: 'absolute', left: 64, top: 212 + y(i) - 20, fontSize: 29, color: plan.times.includes(t) ? INK : '#5f6b7c' }}>{hour(t).replace(/^(오전|오후) /, '')}</div>)}
        {spots.map((p, i) => <div key={p.x} style={{ position: 'absolute', left: 64 + p.x - 33, top: 212 + p.y - 23, width: 66, display: 'flex', justifyContent: 'center', color: '#fff', fontSize: 40 }}>{`${i + 1}`}</div>)}
        {stops.map((s, i) => (
          <div key={s.key} style={{ position: 'absolute', left: 64 + (W / stops.length) * i, top: 806, width: W / stops.length - 14, display: 'flex', flexDirection: 'column', background: shut[i] ? SHUT : TONE[values[i]!.level], color: !shut[i] && values[i]!.level === '붐빔' ? '#fff' : INK, borderRadius: 10, padding: '18px 20px', lineHeight: 1.25 }}>
            <span style={{ fontSize: 31 }}>{hour(plan.times[i])}</span>
            <span style={{ fontSize: 42 }}>{shut[i] ? '문 닫음' : values[i]!.level}</span>
            <span style={{ fontSize: 28 }}>{about(values[i]!)}</span>
          </div>
        ))}
        <div style={{ position: 'absolute', left: 64, top: 1008, fontSize: 24, color: '#5f6b7c' }}>{`지금 가도 될까? how-many-now.vercel.app, 사람 수: 서울시 예측 (${clock(Math.max(...mine.map((c) => c.at)))} 자료)`}</div>
      </div>
    ),
    { width: 1080, height: 1080, fonts: await fonts(), headers: { 'Cache-Control': 'public, max-age=300' } },
  );
}
