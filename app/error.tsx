'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="ground quiet" style={{ flex: 1 }}>
      <div className="wrap search">
        <h1>화면을 열지 못했어요</h1>
        <p>잠깐 문제가 생겼어요. 다시 열어 주세요.</p>
        <button type="button" onClick={reset}>다시 열기</button>
      </div>
    </main>
  );
}
