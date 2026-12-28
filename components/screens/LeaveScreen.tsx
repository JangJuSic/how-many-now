import { useEffect, useState } from 'react';
import { sayAt, type At } from '../../lib/board.ts';
import { dustAt, type Dusty } from '../../lib/dust.ts';
import { adviceOf, legsOf, RIDES, type Leg, type Ride } from '../../lib/leave.ts';
import { josa } from '../../lib/paper.ts';
import { useMeetings } from '../promises.ts';
import { Share } from '../Share.tsx';
import type { App } from './app.ts';
import { AirStrip, count, toneOf, weatherOf } from './parts.tsx';
import css from './screens.module.css';

const KEY = 'ride';
const rideName = (m: Ride) => (m === 30 ? '30분' : m % 60 ? `${Math.floor(m / 60)}시간 30분` : `${m / 60}시간`);
const TEN = 10 * 60e3;

/** 가는 데 걸리는 시간을 고르면, 몇 시에 나서야 여유로울 때 도착하는지 알려준다. */
export function LeaveScreen({ app }: { app: App }) {
  const { board, spot } = app;
  const [ride, setRide] = useState<Ride>(60);
  const [picked, setPicked] = useState<{ spot: string; arrive: number }>();
  const meetings = useMeetings();
  // 지난번에 고른 시간을 이 기기에서만 기억한다.
  useEffect(() => {
    try {
      const kept = RIDES.find((m) => String(m) === localStorage.getItem(KEY));
      if (kept) setRide(kept);
    } catch {
      // 저장을 막아 둔 브라우저에서는 1시간으로 둔다.
    }
  }, []);
  const choose = (m: Ride) => {
    setRide(m);
    setPicked(undefined);
    try { localStorage.setItem(KEY, String(m)); } catch { /* 저장을 막아 둔 브라우저 */ }
  };

  if (board.state) return <div className={css.in}><h1 className={css.title}>{board.state === 'waiting' ? '사람 수를\n받고 있어요' : '사람 수가\n잠깐 안 와요'}</h1><p className={css.lead}>서울시 값이 와야 나설 시각을 알 수 있어요. 짐작한 숫자는 보여드리지 않아요.</p></div>;

  const legs = legsOf(board, spot, ride);
  const advice = adviceOf(legs);
  const own = legs.find((l) => picked?.spot === spot.name && l.arrive === picked.arrive);
  const leg = own ?? advice?.leg;
  /** 지금 나서면 도착하는 때는 10분 단위로 말한다. */
  const arriving = (l: Leg) => {
    if (l.leave) return sayAt(board, l.arrive);
    const near = Math.round(l.arrive / TEN) * TEN;
    const minute = Math.round((near % 3600e3) / 60e3);
    return `${sayAt(board, near - (near % 3600e3))}${minute ? ` ${minute}분` : ''}`;
  };
  const leaving = (at: At) => (at ? `${sayAt(board, at)}에` : '지금');
  const title = !leg ? `${josa(spot.name, '은', '는')}\n도착할 때 문 연 때가 없어요`
    : own ? `${leaving(leg.leave)} 나서면\n${leg.shut ? '문 닫은 때 도착해요' : leg.value ? `‘${leg.value.level}’일 때 도착해요` : '몇 명인지 몰라요'}`
    : advice!.kind === 'least' ? `여유로운 때는 없어요.\n${leaving(leg.leave)} 나서면 ‘${leg.value!.level}’이에요`
    : advice!.kind === 'any' ? '언제 나서도\n여유로울 때 도착해요'
    : advice!.kind === 'until' ? (leg.leave ? `늦어도 ${sayAt(board, leg.leave)}에는\n나서야 여유로울 때 도착해요` : '지금 바로 나서야\n여유로울 때 도착해요')
    : `${leaving(leg.leave)} 나서면\n여유로울 때 도착해요`;

  return (
    <div className={css.in}>
      <h1 className={css.title} aria-live="polite">{title}</h1>
      <div className={css.two}>
        <button type="button" className={css.ask} aria-haspopup="dialog" onClick={() => app.askPlace({ title: '어디로 갈까요?', current: spot.name, at: () => leg?.arrive && board.hours.includes(leg.arrive) ? leg.arrive : 0, done: app.look })}>{spot.name}</button>
      </div>
      <div className={css.rides} role="group" aria-label="가는 데 걸리는 시간">
        <span>가는 데</span>
        {RIDES.map((m) => <button key={m} type="button" aria-pressed={m === ride} onClick={() => choose(m)}>{rideName(m)}</button>)}
      </div>
      <AirStrip app={app} spot={spot} at={0} />
      <table className={css.legs}>
        <thead><tr><th scope="col">나설 때</th><th scope="col">도착</th><th scope="col">그때 사람</th><th scope="col">날씨</th><th scope="col">미세<wbr />먼지</th><th scope="col">초미세<wbr />먼지</th></tr></thead>
        <tbody>
          {legs.map((l) => {
            const weather = weatherOf(app, spot, l.arrive);
            const dust = dustAt(board.dusts, l.arrive);
            return (
              <tr key={l.arrive} aria-current={l === leg || undefined} onClick={() => setPicked({ spot: spot.name, arrive: l.arrive })}>
                <th scope="row"><button type="button" aria-label={`${leaving(l.leave)} 나서기`}><Lines text={l.leave ? sayAt(board, l.leave) : '지금'} /></button></th>
                <td><Lines text={arriving(l)} /></td>
                <td>{l.shut ? <b className={css.shut}>문 닫음</b> : l.value ? <><b className={toneOf(board, spot, l.arrive < board.hours[0] ? 0 : l.arrive)}>{l.value.level}</b><small>{count(l.value.max)}</small></> : '모름'}</td>
                <td>{weather ? <>{weather.sky === '구름 많음' ? '구름' : weather.sky}<small>{weather.temp}도</small></> : app.airing ? '…' : '모름'}</td>
                <Dust value={dust?.dust} />
                <Dust value={dust?.fine} />
              </tr>
            );
          })}
        </tbody>
      </table>
      {leg && !leg.shut && leg.value && (
        <div className={css.does}>
          {leg.leave > 0 && (
            <a
              className={css.strong} href={`/alarm/${encodeURIComponent(spot.slug)}?at=${leg.arrive}&ride=${ride}`} download="plan.ics"
              onClick={() => { if (!meetings.has(spot.slug, leg.arrive)) meetings.toggle({ slug: spot.slug, name: spot.name, at: leg.arrive, seen: leg.value!.min || leg.value!.max, level: leg.value!.level }); }}
            >
              {sayAt(board, leg.leave)}에 나서라고 알림
            </a>
          )}
          <Share path={`/place/${encodeURIComponent(spot.slug)}${leg.leave ? `?at=${leg.arrive}` : ''}`} text={`${spot.name}, ${leaving(leg.leave)} 나서면 ${arriving(leg)}에 도착해. 그때 ‘${leg.value.level}’일 거래. (서울시 예측)`}>같이 갈 사람에게 보내기</Share>
        </div>
      )}
      <p className={css.src}>
        줄을 누르면 그때로 바뀌어요. 걸리는 시간은 직접 고른 값이고, 길이 막히는 것은 넣지 않았어요. 사람 수는 서울시 예측에서 많게 잡은 값이에요.{spot.zone && ` ${spot.zone} 전체를 센 수예요.`}
      </p>
      <p className={css.src}>
        {board.dusts?.length
          ? <>표의 먼지는 잰 값이 아니라 서울 전체를 한 값으로 계산한 예보예요. 3시간 간격의 예보를 1시간으로 나눠서 실제와 다를 수 있어요. 출처: <a href="https://open-meteo.com/en/docs/air-quality-api">Open-Meteo</a>, CAMS</>
          : '먼지 예보가 잠깐 안 와요. 위에는 지금 잰 값이 있어요.'}
      </p>
    </div>
  );
}

const Dust = ({ value }: { value?: Dusty }) => <td>{value ? <>{value.label}<small>{value.value}</small></> : '모름'}</td>;
/** 좁은 칸에서 "오전 / 7:30"으로 끊는다. */
const Lines = ({ text }: { text: string }) => {
  const [, before, h, m] = text.match(/^(.*) (\d+)시(?: (\d+)분)?$/) ?? [];
  return h ? <>{before}<b>{m ? `${h}:${m}` : `${h}시`}</b></> : <b>{text}</b>;
};
