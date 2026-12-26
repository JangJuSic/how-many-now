import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Foot } from '../../../components/Foot.tsx';
import { Hours } from '../../../components/Hours.tsx';
import { SaveButton } from '../../../components/SaveButton.tsx';
import { Said } from '../../../components/Said.tsx';
import { entityUrl, questionUrl, weekName } from '../../../lib/answers.ts';
import { getSaid } from '../../../lib/said.ts';
import { Soon } from '../../../components/Soon.tsx';
import { SearchBar } from '../../../components/SearchBar.tsx';
import { about, clock, hour, LEVEL_TEXT, levelRank, type Live, type LiveResult } from '../../../lib/crowd.ts';
import { CHECKED, doorsAt, goodToGo, sayHours } from '../../../lib/doors.ts';
import type { Place } from '../../../lib/places.ts';
import { genrankUrl, getPicks } from '../../../lib/genrank.ts';
import { QUESTIONS, weekLabel } from '../../../lib/questions.ts';
import { hrefOf, nearbyFun, placeBySlug, shortName, slugOf } from '../../../lib/search.ts';
import { getLive } from '../../../lib/seoul.ts';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ from?: string | string[]; at?: string | string[] }> };

const find = async (params: Props['params']) => {
  try {
    return placeBySlug(decodeURIComponent((await params).slug));
  } catch {
    return undefined;
  }
};

/** 약속 시각. 지난 이틀과 앞으로 이틀 안의 값만 받는다. */
const planAt = (at: unknown) => (typeof at === 'string' && /^\d{13}$/.test(at) && Math.abs(Number(at) - Date.now()) < 2 * 24 * 3600e3 ? Number(at) : undefined);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const place = await find(params);
  if (!place) return {};
  const name = shortName(place);
  const at = planAt((await searchParams).at);
  const title = at ? `${hour(at)}에 ${name}에서 만나요` : `${name} 지금 사람 많아요? 현재 인원과 미세먼지`;
  // 약속 링크의 미리보기에는 AI의 말과 그 시각의 사람을 그린 그림을 쓴다. AI가 말하지 않은 곳은 기본 그림이 나온다.
  const card = at && (await getSaid())?.said.some((s) => s.place === place.name) ? `/card/${encodeURIComponent(slugOf(place))}?at=${at}` : undefined;
  const description = `${name}에 지금 대략 몇 명 있는지, 언제 덜 붐비는지, 초미세먼지는 어떤지 서울시 실시간 자료로 알려드려요.`;
  return { title, description, alternates: { canonical: hrefOf(place) }, openGraph: { title, description, url: hrefOf(place), ...(card && { images: [{ url: card, width: 1080, height: 1080 }] }) } };
}

const WHY: Record<Exclude<LiveResult, { ok: true }>['reason'], string> = {
  'no-key': '서울시 자료에 아직 연결하지 않았어요. 짐작한 숫자는 보여드리지 않아요.',
  'wrong-place': '서울시가 다른 곳의 값을 보내왔어요. 틀린 숫자라서 보여드리지 않아요.',
  empty: '서울시 자료에 이곳의 지금 값이 비어 있어요. 조금 뒤에 다시 열어 주세요.',
  old: '서울시 자료가 한동안 새로 올라오지 않았어요. 오래된 숫자는 보여드리지 않아요.',
  failed: '서울시 자료를 불러오지 못했어요. 조금 뒤에 다시 열어 주세요.',
};

/** 앞으로 12시간 중 사람이 가장 적은 때. 지금보다 뚜렷하게 적을 때만 알린다. */
function quieter(live: Live, name: string) {
  const best = live.forecast.filter((f) => goodToGo(name, f.at)).reduce<Live['forecast'][number] | undefined>((a, f) => (!a || f.max < a.max ? f : a), undefined);
  return best && best.max < live.min * 0.85 ? best : undefined;
}

const korean = (list: string) => list.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, _y, m, d) => `${Number(m)}월 ${Number(d)}일`);

async function LessCrowded({ place, live }: { place: Place; live: Live }) {
  const near = nearbyFun(place, 4);
  const all = await Promise.all(near.map(async (n) => ({ ...n, result: await getLive(n.place) })));
  const known = all.filter((n) => n.result.ok);
  const best = known
    .map((n) => ({ ...n, live: (n.result as { live: Live }).live }))
    .filter((n) => levelRank(n.live.level) < levelRank(live.level) && goodToGo(shortName(n.place), Date.now()))
    .sort((a, b) => levelRank(a.live.level) - levelRank(b.live.level) || a.km - b.km)[0];
  if (!best) return <>{known.length ? '가까운 곳도 비슷하게 붐벼요' : '가까운 곳 값을 못 불러왔어요'}</>;
  return (
    <>
      <b><Link href={hrefOf(best.place)} prefetch={false}>{shortName(best.place)}</Link></b>
      <small>{best.live.level}, {about(best.live)}. 직선거리 {best.km.toFixed(1)}km</small>
    </>
  );
}

/** AI들이 이곳을 조용하다고 쓴 문장 */
async function SaidHere({ place }: { place: Place }) {
  const said = (await getSaid())?.said.filter((s) => s.place === place.name).slice(0, 4) ?? [];
  if (!said.length) return null;
  return (
    <section className="wrap section">
      <h2>AI는 조용하다고 했어요</h2>
      <ul className="rows said">
        {said.map((s) => (
          <li key={s.ai + s.text}>
            <a href={questionUrl(s.asked)}>
              <span><q><Said scene={s} /></q><small>{s.ai}, {weekName(s.week)}. GenRank.com에서 답 보기</small></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 이 장소를 추천한 GenRank 질문. 질문마다 AI들의 답으로 가는 링크를 단다. */
async function Recommended({ place, inside }: { place: Place; inside?: string }) {
  const all = await Promise.all(QUESTIONS.map(async (q) => ({ q, data: await getPicks(q) })));
  const rows = all.flatMap(({ q, data }) =>
    (data?.picks ?? [])
      .filter((p) => p.match?.place.name === place.name && (!inside || p.match.from === inside))
      .map((p) => ({ q, data: data!, p })),
  );
  if (!rows.length) return null;
  const page = entityUrl(rows[0].p.name.replace(/ /g, '-'));
  return (
    <section className="wrap section">
      <h2>AI가 이런 날에 추천했어요</h2>
      <ul className="rows">
        {rows.map(({ q, data, p }) => (
          <li key={q.key + p.name}>
            <a href={genrankUrl(q)}>
              <span><strong>{q.title}</strong><small>{p.name}, GenRank.com에서 답 보기</small></span>
              <span className="num">AI {data.total}개 중 {p.ais}개</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="more">출처: {page ? <a href={page}>GenRank.com에서 {rows[0].p.name} 더 보기</a> : <a href={genrankUrl(rows[0].q)}>GenRank.com {rows[0].q.title}</a>} ({weekLabel(rows[0].data.week)} 측정)</p>
    </section>
  );
}

/** 약속을 받은 사람이 여는 첫 줄. 보낸 때의 값이 아니라 지금의 새 예측을 보여준다. */
function Plan({ live, at }: { live: Live; at: number }) {
  const value = at <= Date.now() ? live : live.forecast.find((f) => f.at === at);
  return (
    <p className="plan">
      <b>{hour(at)}에 만나기로 한 곳이에요.</b>{' '}
      {!value ? '그 시각의 예측은 아직 없어요.' : at <= Date.now() ? `지금 ${about(value)}, ${LEVEL_TEXT[value.level]}.` : `새 예측은 ${about(value)}, ${value.level}${value.level === '여유' ? '예요' : '이에요'}.`}
    </p>
  );
}

async function LiveView({ place, name, at }: { place: Place; name: string; at?: number }) {
  const result = await getLive(place);
  if (!result.ok) {
    return (
      <>
        <section className="ground quiet">
          <div className="wrap live">
            <div className="unknown" aria-hidden="true">?</div>
            <p className="big">지금은 몇 명인지 몰라요</p>
            <p>{WHY[result.reason]}{result.at ? ` 마지막 값은 ${clock(result.at)}에 잰 거예요.` : ''}</p>
          </div>
        </section>
      </>
    );
  }
  const { live } = result;
  const less = quieter(live, name);
  const most = live.ages?.reduce((a, b) => (b.rate > a.rate ? b : a));
  const top = Math.max(...(live.ages?.map((a) => a.rate) ?? [1]));
  const { weather } = live;
  const doors = doorsAt(name, Date.now());
  return (
    <>
      <section className="hero">
        <div className="wrap">{at && <Plan live={live} at={at} />}<Hours live={live} name={name} path={hrefOf(place)} /></div>
      </section>
      <div className="wrap">
        <dl className="facts">
          {doors.state !== 'free' && (
            <div>
              <dt>오늘 여는 시간</dt>
              <dd>
                <b>{sayHours(doors)}</b>
                {doors.note && <small>{doors.note}</small>}
                {doors.url && <small><a href={doors.url} target="_blank" rel="noreferrer">공식 안내</a> ({CHECKED} 확인)</small>}
              </dd>
            </div>
          )}
          <div>
            <dt>미세먼지</dt>
            <dd>{live.coarse ? <><b>{live.coarse.label} {live.coarse.value}</b><small>{clock(live.coarse.at)} 기준</small></> : '지금 값이 비어 있어요'}</dd>
          </div>
          <div>
            <dt>초미세먼지</dt>
            <dd>
              {live.dust ? (
                <><b>{live.dust.label} {live.dust.value}</b><small>{clock(live.dust.at)} 기준</small></>
              ) : '지금 값이 비어 있어요'}
            </dd>
          </div>
          {weather && (
            <div>
              <dt>날씨</dt>
              <dd>
                <b>{weather.temp}도</b>
                {weather.rain && <small>{weather.rain}</small>}
                {weather.sunset && <small>해 지는 시각 {clock(Date.parse(`1970-01-01T${weather.sunset}:00+09:00`))}</small>}
              </dd>
            </div>
          )}
          <div>
            <dt>덜 붐빌 때</dt>
            <dd>
              {less ? (
                <><b>{hour(less.at)}</b><small>{about(less)}{less.min ? '으로' : '로'} 줄 거라고 예측해요</small></>
              ) : live.forecast.length ? '문 연 때 중에는 뚜렷하게 줄지 않아요' : '예측 자료가 없어요'}
            </dd>
          </div>
          {live.level !== '여유' && (
            <div>
              <dt>가까운 덜 붐비는 곳</dt>
              <dd><Suspense fallback="찾는 중"><LessCrowded place={place} live={live} /></Suspense></dd>
            </div>
          )}
        </dl>
      </div>
      {live.ages && most && (
        <section className="wrap section">
          <h2>지금은 {most.label}{/대$/.test(most.label) ? '가' : '이'} 가장 많아요</h2>
          <ul className="ages">
            {live.ages.map((a) => (
              <li key={a.label}>
                <span>{a.label}</span>
                <span className="track"><i style={{ width: `${(a.rate / top) * 100}%` }} /></span>
                <b>{Math.round(a.rate)}%</b>
              </li>
            ))}
          </ul>
          {live.visitors !== undefined && <p>이 동네에 살지 않는 사람이 {Math.round(live.visitors)}%예요.</p>}
        </section>
      )}
      {live.events.length > 0 && (
        <section className="wrap section">
          <h2>지금 근처에서 하는 행사</h2>
          <ul className="rows">
            {live.events.map((e) => (
              <li key={e.url}>
                <a href={e.url} target="_blank" rel="noreferrer">
                  <span><strong>{e.name}</strong><small>{e.place}</small></span>
                  <span className="num"><small>{korean(e.until)}까지</small></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default async function PlacePage({ params, searchParams }: Props) {
  const place = await find(params);
  if (!place) notFound();
  const { from, at } = await searchParams;
  const inside = place.inside.find((n) => n === from);
  const name = shortName(place);
  return (
    <>
      <SearchBar value={inside ?? name} />
      <main>
        <div className="place">
          <div className="wrap">
            <div className="head"><h1>{inside ?? name}</h1><SaveButton slug={slugOf(place)} /></div>
            {inside && <p className="lead">{inside}만 따로 잰 값은 없어서, {name} 일대의 사람 수를 보여드려요.</p>}
          </div>
        </div>
        <Soon
          view={LiveView({ place, name: inside ?? name, at: planAt(at) })}
          fallback={
            <section className="hero">
              <div className="wrap"><p className="big">지금 사람 수를<br />불러오고 있어요</p></div>
            </section>
          }
        />
        <Suspense fallback={null}><SaidHere place={place} /></Suspense>
        <Suspense fallback={null}><Recommended place={place} inside={inside} /></Suspense>
      </main>
      <Foot />
    </>
  );
}
