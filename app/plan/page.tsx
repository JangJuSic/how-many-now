import type { Metadata } from 'next';
import Link from 'next/link';
import { Flow } from '../../components/Flow.tsx';
import { Foot } from '../../components/Foot.tsx';
import { hour } from '../../lib/crowd.ts';
import { hoursOf, planQuery, readPlan, type Stop } from '../../lib/flow.ts';
import { allStops, getAir, getCrowds, stopByKey } from '../../lib/outing.ts';
import { SITE_NAME } from '../../lib/site.ts';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ p?: string | string[]; t?: string | string[]; from?: string | string[] }> };

async function find(searchParams: Props['searchParams']) {
  const { p, t } = await searchParams;
  const plan = readPlan(p, t, Date.now());
  const stops = plan?.keys.map(stopByKey) ?? [];
  if (!plan || !stops.every((s): s is Stop => !!s) || new Set(stops.map((s) => s.slug)).size < stops.length) return undefined;
  return { stops, times: plan.times, query: planQuery(stops, stops.map((_, i) => i), plan.times) };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const plan = await find(searchParams);
  const robots = { index: false };
  if (!plan) return { title: '받은 계획', robots };
  const title = `${hour(plan.times[0])}, ${plan.stops[0].name}에서 만나요`;
  const description = `${plan.stops.map((s, i) => `${hour(plan.times[i])} ${s.name}`).join(', ')}. 열면 그 시각의 새 예측이 나와요.`;
  return { title, description, robots, openGraph: { title, description, images: [{ url: `/plan/card?${plan.query}`, width: 1080, height: 1080 }] } };
}

export default async function PlanPage({ searchParams }: Props) {
  const plan = await find(searchParams);
  const mine = (await searchParams).from === 'mine';
  const crowds = plan ? await getCrowds() : {};
  const air = plan ? await getAir(plan.stops) : {};
  const known = !!plan && plan.stops.some((s) => crowds[s.slug]);
  const hours = plan ? [...new Set([...hoursOf(plan.stops.flatMap((s) => crowds[s.slug] ?? [])), ...plan.times])].sort((a, b) => a - b) : [];
  return (
    <>
      <header className="wrap board mast">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <h1>{plan && mine ? <>내가 받은 답,<br />사람들과 엇갈려 가기</> : plan ? <>{hour(plan.times[0])},<br />{plan.stops[0].name}에서 만나요</> : '이 계획은 열 수 없어요'}</h1>
        <p>{plan && mine ? '붙여 넣은 답에 나온 순서예요. 시각과 갈 곳은 바꿀 수 있어요.' : plan ? '받은 순서예요. 사람 수는 지금 새로 받은 예측이에요.' : '날짜가 지났거나 주소가 잘렸어요. 새로 골라 보세요.'}</p>
      </header>
      <main>
        {plan && known && <div className="wrap board"><Flow stops={plan.stops} times={plan.times} hours={hours} crowds={crowds} places={allStops(crowds)} air={air} now={Date.now()} /></div>}
        {plan && !known && (
          <section className="wrap list">
            <h2>지금은 사람 수를 못 불러왔어요</h2>
            <ol className="stops">{plan.stops.map((s, i) => <li key={s.key}><i>{i + 1}</i><span><b>{hour(plan.times[i])} {s.name}</b></span></li>)}</ol>
          </section>
        )}
        <p className="wrap"><Link className="button" href="/">다른 곳으로 새로 짜기</Link></p>
      </main>
      <Foot />
    </>
  );
}
