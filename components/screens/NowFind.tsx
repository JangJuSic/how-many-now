import { useContext, useState } from 'react';
import { SPOTS, findSpots, type Spot } from '../../lib/spots.ts';
import { valueAt } from '../../lib/board.ts';
import { about } from '../../lib/crowd.ts';
import { AppContext } from './context.ts';
import { levelOf, nothing, Search, toneOf } from './parts.tsx';
import css from './screens.module.css';

export const FIND_NOW = 'find-now';
/** 먼저 보이는 줄 수 */
const SHORT = 6;

/** 장소를 치면 지금 붐비는지 바로 보이고, 누르면 아래 그림이 그곳으로 바뀐다. */
export function NowFind({ onPick }: { onPick: (spot: Spot) => void }) {
  const app = useContext(AppContext);
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  if (!app) return null;
  const { board } = app;
  const typed = query.trim();
  const list = typed ? findSpots(query) : [];
  const known = (s: Spot) => !!valueAt(board, s, 0);
  const pick = (s: Spot) => {
    setQuery('');
    setAll(false);
    (document.activeElement as HTMLElement | null)?.blur();
    onPick(s);
  };
  return (
    <div className={css.nowFind}>
      <Search id={FIND_NOW} label={`서울 ${SPOTS.length}곳에서 찾기`} value={query} onChange={(text) => { setQuery(text); setAll(false); }} onEnter={() => { const first = list.find(known); if (first) pick(first); }} />
      {typed && (
        <div aria-live="polite">
          {list.length ? (
            <>
              <p className={css.many}>{list.length}곳, 지금 이만큼 있어요</p>
              <ul className={css.hits}>
                {(all ? list : list.slice(0, SHORT)).map((s) => {
                  const value = valueAt(board, s, 0);
                  return (
                    <li key={s.name}>
                      <button type="button" disabled={!value} onClick={() => pick(s)}>
                        <b>{s.name}</b>
                        <span>{value && <small>{about(value)}</small>}<i className={toneOf(board, s, 0)} />{levelOf(board, s, 0)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!all && list.length > SHORT && <button type="button" className={css.rest} onClick={() => setAll(true)}>{list.length}곳 모두 보기</button>}
            </>
          ) : <p className={css.none}>‘{typed}’ {nothing}</p>}
        </div>
      )}
    </div>
  );
}
