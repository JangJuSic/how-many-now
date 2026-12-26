import { useState } from 'react';
import { digits, findingOf, inOrder, isShut, peakOf, sayAt, signOf, slotsOf, spotsOf, valueAt } from '../../lib/board.ts';
import { clock } from '../../lib/crowd.ts';
import { doorsAt, sayHours } from '../../lib/doors.ts';
import { findSpots, spotOf, type Spot } from '../../lib/spots.ts';
import { SkyMark } from '../SkyMark.tsx';
import type { App } from './app.ts';
import { AirStrip, count, Groups, inGroup, nothing, Origin, Search, weatherOf, type Group } from './parts.tsx';
import css from './screens.module.css';

/** 몇 시까지 여유로운지 보는 안내판. 세 곳까지 담아 시각을 고른다. */
export function BoardScreen({ app }: { app: App }) {
  const { board, spot, trip, base } = app;
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group>('전체');
  const [open, setOpen] = useState('');
  const typed = query.trim();
  const list = typed ? findSpots(query) : spotsOf(board).filter(inGroup(board, group));
  const visits = inOrder(trip);
  const mine = typed ? [] : visits.map((v) => spotOf(v.name)!);
  const rest = typed ? list : list.filter((s) => !mine.includes(s));
  const { all, busy } = findingOf(board);

  const pin = (name: string) => {
    app.setNote('');
    if (trip.some((v) => v.name === name)) return app.setTrip(trip.filter((v) => v.name !== name));
    if (trip.length === 3) return app.setNote('세 곳까지 담을 수 있어요. 하나를 빼고 담아 주세요.');
    const taken = trip.map((v) => v.at);
    const slots = slotsOf(board);
    const last = Math.max(0, ...taken);
    // 앞에 담은 곳에서 두 시간 뒤를 먼저 권한다.
    const at = slots.find((s) => s >= last + 2 * 3600e3 && !taken.includes(s)) ?? slots.find((s) => s && !taken.includes(s)) ?? 0;
    app.look(name);
    app.setTrip([...trip, { name, at }]);
    app.askTime(name, at, (t) => app.setTrip([...trip, { name, at: t }]));
  };
  const show = (name: string) => {
    if (open !== name) app.look(name);
    setOpen(open === name ? '' : name);
  };
  const row = (s: Spot) => <Row key={s.name} app={app} spot={s} no={visits.findIndex((v) => v.name === s.name) + 1} open={open === s.name} onOpen={() => show(s.name)} onPin={() => pin(s.name)} />;

  return (
    <div className={css.in}>
      <h1>AI가 조용하다던 곳,<br />몇 시까지 조용할까요?</h1>
      <p className={css.finding}>
        {board.state === 'waiting' ? '사람 수를 받고 있어요. AI의 말부터 보세요.'
          : board.state === 'down' ? '서울시 사람 수가 잠깐 안 와요. AI의 말과 원문은 볼 수 있어요.'
          : !all ? '지금은 AI 답을 못 불러왔어요. 사람 수는 볼 수 있어요.'
          : busy ? <>{all}곳 가운데 <b>{busy}곳이 {board.hours.length ? `${board.hours.length}시간 안에` : '지금'} 붐벼요.</b></>
          : `${all}곳 모두 ${board.hours.length}시간 안에는 붐비지 않아요.`}
      </p>
      <Search id="find" label="서울 장소 찾기" value={query} onChange={setQuery} onEnter={() => { if (typed && list[0]) { app.look(list[0].name); setOpen(list[0].name); } }} />
      <Groups className={css.chips} value={typed ? undefined : group} onPick={(g) => { setGroup(g); setQuery(''); }} />
      {!board.state && (
        <div aria-live="polite">
          <p className={css.whose}>{spot.name}</p>
          <AirStrip app={app} spot={spot} at={app.timeOf(spot.name)} />
        </div>
      )}
      {!board.state && <p className={css.hint} data-stop={!!app.note || undefined} aria-live="polite">{app.note || '동그라미를 눌러 세 곳까지 담고, 갈 시각을 고르세요.'}</p>}
      {mine.length > 0 && <ul className={css.mine}>{mine.map(row)}</ul>}
      <p className={css.many} aria-live="polite">{typed ? (list.length ? `${list.length}곳을 찾았어요.` : '') : `${group === '전체' ? '서울' : group} ${list.length}곳${board.state ? '' : base ? `, ${sayAt(board, base)}에 보면` : ', 지금'}`}</p>
      {typed && !list.length ? <p className={css.none}><b>‘{typed}’</b> {nothing}</p> : <ul>{rest.map(row)}</ul>}
      {trip.length > 0 && <button type="button" className={css.see} onClick={() => app.go('route')}>이동 순서 그림 보기 ({trip.length}곳)</button>}
      <p className={css.src}>
        {board.measured && `사람 수는 ${clock(board.measured)}에 잰 값과 서울시 예측이에요. `}큰 숫자는 여유가 끝나는 시각이에요. 서울시가 사람 수를 재는 121곳과 그 안의 이름난 곳을 모두 담았어요. {board.news}
      </p>
    </div>
  );
}

function Row({ app, spot, no, open, onOpen, onPin }: { app: App; spot: Spot; /** 가는 차례. 안 담았으면 0 */ no: number; open: boolean; onOpen: () => void; onPin: () => void }) {
  const { board } = app;
  const at = app.timeOf(spot.name);
  const sign = signOf(board, spot, at);
  const weather = weatherOf(app, spot, at);
  const told = board.told[spot.name];
  const value = valueAt(board, spot, at);
  const peak = peakOf(board, spot);
  const most = valueAt(board, spot, peak);
  const hours = sayHours(doorsAt(spot.door, at || board.now));
  const air = app.airs[spot.slug];
  return (
    <li className={css.row} data-tone={sign.tone}>
      <div className={css.line}>
        {!board.state && <button type="button" className={css.pin} aria-pressed={no > 0} aria-label={no ? `${spot.name} ${no}번에서 빼기` : `${spot.name} 담고 시각 고르기`} onClick={onPin}><i>{no || '+'}</i></button>}
        <div>
          <p className={css.word}>{told ? <>AI: “{told.claim}” <Origin url={told.url}>GenRank 원문</Origin></> : spot.kind}</p>
          <button type="button" className={css.name} aria-expanded={open} onClick={onOpen}>{spot.name}{weather && <small><SkyMark sky={weather.sky} /> {weather.temp}도</small>}</button>
        </div>
        <p className={css.sign}>
          {sign.until ? <span className={css.flap} key={sign.until}><i>{digits(sign.until)}</i><i>00</i></span> : <b>{sign.big}</b>}
          <span>{sign.small}</span>
        </p>
      </div>
      {no > 0 && <button type="button" className={css.time} onClick={() => app.askTime(spot.name, at, (t) => app.move(spot.name, t))}>{at ? `${sayAt(board, at)}에` : '지금'} 가기</button>}
      {open && (
        <div className={css.more}>
          {told && <p>{told.ai}: “{told.text}” <span className={css.week}>({told.week})</span></p>}
          {value && most && <p>{sayAt(board, at)} 최대 {count(value.max)}{peak !== at && `, 가장 많을 때는 ${sayAt(board, peak)} ${count(most.max)}`}{isShut(board, spot, at) && ' (문 닫은 때)'}</p>}
          {spot.zone && <p>사람 수는 {spot.zone} 전체의 값이에요.</p>}
          {hours && <p>{hours}</p>}
          {air?.dust && air.fine && <p>미세먼지 {air.dust.label} {air.dust.value}, 초미세먼지 {air.fine.label} {air.fine.value}</p>}
          <button type="button" className={css.read} onClick={() => { app.look(spot.name); app.go('paper'); }}>{spot.name} 기사 보기</button>
        </div>
      )}
    </li>
  );
}
