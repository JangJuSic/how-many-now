'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Air } from '../../lib/air.ts';
import { firstLook, firstTrip, fitTrip, leadOf, moveVisit, sayAt, type At, type Board, type Visit } from '../../lib/board.ts';
import { josa } from '../../lib/paper.ts';
import { spotOf } from '../../lib/spots.ts';
import { SCREENS, type App, type ScreenKey } from './app.ts';
import { AppContext } from './context.ts';
import { BoardScreen } from './BoardScreen.tsx';
import { CrowdScreen } from './CrowdScreen.tsx';
import { LeaveScreen } from './LeaveScreen.tsx';
import { PaperScreen } from './PaperScreen.tsx';
import { RouteScreen } from './RouteScreen.tsx';
import { PlaceSheet, TimeSheet } from './Sheets.tsx';
import css from './screens.module.css';

/** 이보다 오래 열어 두었으면 새 자료를 받는다. */
const STALE = 10 * 60e3;
const screenIn = (hash: string) => SCREENS.find((s) => `#${s.key}` === hash)?.key;

type Asking = { kind: 'time'; name: string; at: At; done: (at: At) => void } | { kind: 'place'; ask: Parameters<App['askPlace']>[0] };

/** 지금, 나설 때, 안내판, 사람들, 이동 순서, 정정 기사. 고른 장소와 담은 세 곳을 함께 쓴다. */
export function Screens({ board, now, first, spot: given, trip: received }: { board: Board; /** 서버가 그린 ‘지금’ 화면 */ now: ReactNode; first: ScreenKey; /** 주소에 있는 장소 */ spot?: string; /** 받은 순서 */ trip?: Visit[] }) {
  const router = useRouter();
  const [screen, setScreen] = useState(first);
  const [seen, setSeen] = useState<ScreenKey[]>([first]);
  const [picked, setPicked] = useState<Visit[]>(() => (board.state ? [] : received ?? firstTrip(board)));
  const trip = useMemo(() => fitTrip(board, picked), [board, picked]);
  const [name, setName] = useState(() => given ?? leadOf(board, trip)?.name ?? '경복궁');
  const [airs, setAirs] = useState<Record<string, Air>>(board.airs);
  const [airing, setAiring] = useState(true);
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState<Asking>();
  const base = useMemo(() => firstLook(board), [board]);

  const open = (key: ScreenKey) => {
    setScreen(key);
    setSeen((old) => (old.includes(key) ? old : [...old, key]));
    setNote('');
    window.scrollTo(0, 0);
  };
  const go = (key: ScreenKey) => {
    if (key === screen) return window.scrollTo(0, 0);
    window.history.pushState(null, '', `#${key}`);
    open(key);
  };
  useEffect(() => {
    const read = () => open(screenIn(window.location.hash) ?? first);
    if (screenIn(window.location.hash)) read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [first]);

  // 먼저 온 날씨 밖의 곳은 화면이 열린 뒤 한 번에 받는다.
  useEffect(() => {
    if (board.state === 'waiting') return;
    let gone = false;
    fetch('/skies').then((res) => (res.ok ? res.json() : {})).catch(() => ({})).then((all: Record<string, Air>) => {
      if (gone) return;
      setAirs((old) => ({ ...old, ...all }));
      setAiring(false);
    });
    return () => { gone = true; };
  }, [board]);

  // 오래 열어 둔 화면으로 돌아오면 새 값을 받는다. 고른 곳과 시각은 남는다.
  useEffect(() => {
    if (board.state === 'waiting') return;
    const check = () => { if (!document.hidden && Date.now() - board.now > STALE) router.refresh(); };
    document.addEventListener('visibilitychange', check);
    const timer = setInterval(check, 60e3);
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(timer); };
  }, [board, router]);

  const app: App = {
    board, airs, airing, spot: spotOf(name)!, look: setName, trip, setTrip: setPicked, base, note, setNote, go,
    timeOf: (n) => trip.find((v) => v.name === n)?.at ?? base,
    move: (n, at) => {
      const { trip: next, swapped } = moveVisit(trip, n, at);
      setPicked(next);
      setName(n);
      setNote(swapped ? `같은 시각에 두 곳은 못 가서 ${josa(swapped.name, '은', '는')} ${sayAt(board, swapped.at)}${swapped.at && !(swapped.at % 3600e3) ? '로' : '으로'} 바꿨어요.` : '');
    },
    askTime: (n, at, done) => setAsking({ kind: 'time', name: n, at, done }),
    askPlace: (ask) => setAsking({ kind: 'place', ask }),
  };
  const views = { now: <AppContext value={app}><div className={css.in}>{now}</div></AppContext>, leave: <LeaveScreen app={app} />, board: <BoardScreen app={app} />, crowd: <CrowdScreen app={app} />, paper: <PaperScreen app={app} />, route: <RouteScreen app={app} /> };
  return (
    <div className={css.app} data-screen={screen}>
      <nav className={css.tabs} aria-label="화면 고르기">
        {SCREENS.map((s) => <button key={s.key} type="button" aria-current={s.key === screen ? 'page' : undefined} onClick={() => go(s.key)}>{s.name}</button>)}
      </nav>
      {SCREENS.filter((s) => seen.includes(s.key)).map((s) => <section key={s.key} className={css[s.key]} aria-label={s.name} hidden={s.key !== screen}>{views[s.key]}</section>)}
      {asking?.kind === 'time' && <TimeSheet key={`${asking.name} ${asking.at}`} app={app} name={asking.name} at={asking.at} onPick={asking.done} onClose={() => setAsking(undefined)} />}
      {asking?.kind === 'place' && <PlaceSheet app={app} ask={asking.ask} onClose={() => setAsking(undefined)} />}
    </div>
  );
}
