import Link from 'next/link';
import { Suspense } from 'react';
import { ASKED, questionUrl } from '../lib/answers.ts';
import { SITE_NAME } from '../lib/site.ts';
import { Foot } from './Foot.tsx';
import { FlowHome } from './FlowHome.tsx';
import { Waiting } from './Waiting.tsx';

export function HomeView() {
  return (
    <>
      <header className="wrap board mast">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <h1>서울 나들이 세 곳,<br />사람들과 엇갈려 가기</h1>
        <p>데이트나 가족 외출에서 사람에 치이지 않는 순서를 찾아요.</p>
      </header>
      <main>
        <Suspense fallback={<Waiting />}><FlowHome /></Suspense>
        <details className="wrap fold asked">
          <summary>장소는 어디서 가져왔나요?</summary>
          <p>GenRank.com은 여러 AI에게 매주 같은 질문을 하고 답을 모아요. 그 답에 나온 서울의 놀 곳을 나온 순서대로 가져왔어요.</p>
          <ul>
            {ASKED.map((q) => (
              <li key={q.slug}>
                <Link href={`/ask/${q.slug}`} prefetch={false}>{q.text}</Link>
                <a href={questionUrl(q.slug)}>GenRank.com 원문</a>
              </li>
            ))}
          </ul>
        </details>
        <section className="wrap links">
          <Link href="/quiet">AI가 조용하다던 그곳, 지금 몇 명?<small>AI가 쓴 “조용하고”가 몇 시에 사람에 묻히는지 보여드려요</small></Link>
          <Link href="/check">내가 받은 AI 답 확인하기<small>붙여 넣으면 장소마다 몇 명인지 보고 순서도 바꿔요</small></Link>
          <Link href="/map">서울 지도로 보기<small>놀 곳 70곳의 지금과 12시간 뒤</small></Link>
        </section>
      </main>
      <Foot />
    </>
  );
}
