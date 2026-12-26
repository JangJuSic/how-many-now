import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isShut, mostOf, sayAt, slotsOf, spotsOf, valueAt, type At } from '../../lib/board.ts';
import { findSpots, spotOf } from '../../lib/spots.ts';
import type { App } from './app.ts';
import { count, Cross, levelOf, nothing, Search, toneOf } from './parts.tsx';
import css from './screens.module.css';

/** 아래에서 올라오는 창. 바깥이나 닫기, Esc를 누르면 닫힌다. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = box.current!;
    dialog.showModal();
    // 지금 고른 것이 가운데 보이게 목록만 옮긴다.
    const on = dialog.querySelector<HTMLElement>('[aria-current]');
    const list = on?.closest('ul');
    if (on && list) {
      list.scrollTop = on.offsetTop - list.clientHeight / 2 + on.offsetHeight / 2;
      on.focus({ preventScroll: true });
    }
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={box} className={css.sheet} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={css.sheetHead}><h2>{title}</h2><button type="button" aria-label="닫기" onClick={onClose}><Cross /></button></div>
      {children}
    </dialog>
  );
}

/** 30분마다 붐비는 정도를 보며 시각을 고른다. */
export function TimeSheet({ app, name, at, onPick, onClose }: { app: App; name: string; at: At; onPick: (at: At) => void; onClose: () => void }) {
  const { board } = app;
  const spot = spotOf(name)!;
  const last = board.hours.at(-1);
  return (
    <Sheet title={`${name}, 몇 시로 볼까요?`} onClose={onClose}>
      <ul className={css.slots}>
        {slotsOf(board).map((t) => {
          const value = valueAt(board, spot, t);
          return (
            <li key={t}>
              <button type="button" aria-current={t === at || undefined} onClick={() => { onClose(); onPick(t); }}>
                <b>{sayAt(board, t)}</b>
                <i className={toneOf(board, spot, t)} style={{ width: `${Math.max(8, ((value?.max ?? 0) / mostOf(board, spot)) * 100)}%` }} />
                <span>{levelOf(board, spot, t)}{value && !isShut(board, spot, t) && <small>{count(value.max)}</small>}</span>
              </button>
            </li>
          );
        })}
        <li className={css.later}>{last ? `${sayAt(board, last + 3600e3)}부터는 아직 예측이 없어요. 서울시는 12시간 뒤까지만 예측해요.` : '서울시 예측이 잠깐 안 와서 지금 값만 있어요.'}</li>
      </ul>
    </Sheet>
  );
}

/** 141곳에서 장소를 고른다. */
export function PlaceSheet({ app, ask, onClose }: { app: App; ask: Parameters<App['askPlace']>[0]; onClose: () => void }) {
  const { board } = app;
  const [query, setQuery] = useState('');
  const list = query.trim() ? findSpots(query) : spotsOf(board);
  const taken = (name: string) => !!ask.taken?.includes(name);
  const pick = (name: string) => { onClose(); ask.done(name); };
  return (
    <Sheet title={ask.title} onClose={onClose}>
      <Search id="find-place" label="서울 장소 찾기" value={query} onChange={setQuery} onEnter={() => { const first = list.find((s) => !taken(s.name)); if (query.trim() && first) pick(first.name); }} />
      <ul className={css.places}>
        {list.map((s) => {
          const at = ask.at(s);
          const value = valueAt(board, s, at);
          return (
            <li key={s.name}>
              <button type="button" aria-current={s.name === ask.current || undefined} disabled={taken(s.name)} onClick={() => pick(s.name)}>
                <b>{s.name}</b>
                <span>{taken(s.name) ? '이미 담음' : board.state ? s.kind : <>{sayAt(board, at)} {levelOf(board, s, at)}{value && !isShut(board, s, at) && <small>{count(value.max)}</small>}</>}</span>
              </button>
            </li>
          );
        })}
        {!list.length && <li className={css.none}>{nothing}</li>}
      </ul>
    </Sheet>
  );
}
