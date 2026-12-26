import Link from 'next/link';
import { ASKED, questionUrl } from '../lib/answers.ts';
import { dateline } from '../lib/paper.ts';
import { SITE_NAME } from '../lib/site.ts';
import { Foot } from './Foot.tsx';
import { FlowHome } from './FlowHome.tsx';
import { PaperHome } from './PaperHome.tsx';
import { Soon } from './Soon.tsx';

async function HomeBody(props: { slug?: string; name?: string }) {
  const [paper, flow] = await Promise.all([PaperHome(props), FlowHome()]);
  return <>{paper}{flow}</>;
}

export function HomeView(props: { slug?: string; name?: string }) {
  return (
    <>
      <header className="wrap nameplate">
        <p className="strip"><span>{props.slug ? <Link href="/">{SITE_NAME}</Link> : SITE_NAME}</span><span>{dateline(Date.now())}</span></p>
        <h1>오늘의 정정</h1>
        <p className="motto">감기나 미세먼지가 걱정되는 외출 전에 읽으세요.</p>
      </header>
      <main>
        <Soon view={HomeBody(props)} />
        <details className="wrap fold asked">
          <summary>장소는 어디서 가져왔나요?</summary>
          <p>GenRank.com은 여러 AI에게 매주 같은 질문을 하고 답을 모아요. 그 답에 나온 서울의 놀 곳을 나온 순서대로 가져왔어요.</p>
          <ul>
            {ASKED.map((q) => (
              <li key={q.slug}>
                <Link href={`/ask/${q.slug}`} prefetch={false}>{q.text}</Link>
                <a href={questionUrl(q.slug)}>GenRank.com “{q.short}”</a>
              </li>
            ))}
          </ul>
        </details>
        <section className="wrap links">
          <Link href="/check">내가 받은 AI 답 확인하기<small>붙여 넣으면 장소마다 몇 명인지 보고 순서도 바꿔요</small></Link>
          <Link href="/map">서울 지도로 보기<small>놀 곳 70곳의 지금과 12시간 뒤</small></Link>
        </section>
      </main>
      <Foot />
    </>
  );
}
