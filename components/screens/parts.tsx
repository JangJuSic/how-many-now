import type { ReactNode } from 'react';
import { skyAt } from '../../lib/air.ts';
import { isShut, sayAt, valueAt, type At, type Board } from '../../lib/board.ts';
import { KINDS, type Spot } from '../../lib/spots.ts';
import { SkyMark } from '../SkyMark.tsx';
import type { App } from './app.ts';
import css from './screens.module.css';

const HOUR = 3600e3;
export const count = (n: number) => `${n.toLocaleString('ko-KR')}명`;
/** 단계 색. 문을 닫았거나 값이 없으면 회색이다. */
export const toneOf = (board: Board, spot: Spot, at: At) => {
  const value = valueAt(board, spot, at);
  return isShut(board, spot, at) || !value ? css.shut : { 여유: css.l0, 보통: css.l1, '약간 붐빔': css.l2, 붐빔: css.l3 }[value.level];
};
export const levelOf = (board: Board, spot: Spot, at: At) => (isShut(board, spot, at) ? '문 닫음' : valueAt(board, spot, at)?.level ?? '모름');

/** 그 시각의 하늘과 기온. 지금은 비나 눈, 기온을 방금 잰 값으로 쓴다. */
export function weatherOf({ airs, board }: App, spot: Spot, at: At) {
  const air = airs[spot.slug];
  const sky = skyAt(air, at ? at - (at % HOUR) : null, board.now);
  if (at || !air) return sky && { sky: sky.sky, temp: sky.temp };
  const name = air.rain && air.rain !== '없음' ? air.rain : sky?.sky;
  const temp = air.temp ?? sky?.temp;
  return name && temp !== undefined ? { sky: name, temp: Math.round(temp) } : undefined;
}

/** 날씨, 미세먼지, 초미세먼지. 네 화면이 같은 모양을 쓴다. */
export function AirStrip({ app, spot, at }: { app: App; spot: Spot; at: At }) {
  const air = app.airs[spot.slug];
  const weather = weatherOf(app, spot, at);
  const none = app.airing && !air ? '…' : '모름';
  return (
    <>
      <dl className={css.air}>
        <div><dt>{sayAt(app.board, at)} 날씨</dt><dd>{weather ? <><SkyMark sky={weather.sky} /> {weather.sky} <small>{weather.temp}도</small></> : none}</dd></div>
        <div><dt>미세먼지</dt><dd>{air?.dust ? <>{air.dust.label} <small>{air.dust.value}</small></> : none}</dd></div>
        <div><dt>초미세먼지</dt><dd>{air?.fine ? <>{air.fine.label} <small>{air.fine.value}</small></> : none}</dd></div>
      </dl>
      <p className={css.fine}>{air?.at ? `먼지는 ${air.at}에 잰 값` : '먼지는 지금 값만 있어요'}</p>
    </>
  );
}

/** AI의 말 옆에 늘 붙는 원문 링크 */
export const Origin = ({ url, children }: { url: string; children: ReactNode }) => <a className={css.origin} href={url} target="_blank" rel="noreferrer">{children}</a>;

export function Search({ value, onChange, onEnter, label, id }: { value: string; onChange: (text: string) => void; onEnter?: () => void; label: string; id: string }) {
  return (
    <div className={css.search}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
      <input
        id={id} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" maxLength={40} placeholder={label} aria-label={label} value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); onEnter?.(); } }}
      />
      {value && <button type="button" aria-label="지우기" onClick={() => { onChange(''); document.getElementById(id)?.focus(); }}><Cross /></button>}
    </div>
  );
}
export const Cross = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>;

export const GROUPS = ['전체', 'AI가 조용하다던 곳', ...KINDS] as const;
export type Group = (typeof GROUPS)[number];
export const inGroup = (board: Board, group: Group) => (s: Spot) => group === '전체' || (group === GROUPS[1] ? s.name in board.told : s.kind === group);
export const Groups = ({ value, onPick, className }: { value?: Group; onPick: (g: Group) => void; className: string }) => (
  <div className={className} role="group" aria-label="장소 갈래">
    {GROUPS.map((g) => <button key={g} type="button" aria-pressed={g === value} onClick={() => onPick(g)}>{g}</button>)}
  </div>
);
export const nothing = '맞는 곳이 없어요. 가까운 역이나 동네 이름으로 찾아보세요.';
