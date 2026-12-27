import type { Board } from '../lib/board.ts';

/** 사람 수가 아직 없거나 못 받았을 때, AI의 말과 원문을 먼저 보인다. */
export function Words({ board }: { board: Board }) {
  return (
    <section className="list">
      <h2>{board.state === 'waiting' ? '사람 수를 받고 있어요' : '지금은 사람 수를 못 불러왔어요'}</h2>
      <p>{board.state === 'waiting' ? 'AI가 조용하다던 곳부터 보세요.' : <>서울시 자료가 잠깐 안 와요. 조금 뒤에 <a href="/">다시 열어</a> 주세요. AI의 말과 원문은 볼 수 있어요.</>}</p>
      <ul className="words">
        {Object.entries(board.told).map(([name, t]) => (
          <li key={name}><b>{name}</b> {t.ai}: “{t.text}” <a className="src" href={t.url}>GenRank.com 원문</a> <span className="wk">({t.week})</span></li>
        ))}
      </ul>
    </section>
  );
}
