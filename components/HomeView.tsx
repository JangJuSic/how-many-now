import Link from 'next/link';
import { ASKED, questionUrl } from '../lib/answers.ts';
import { SITE_NAME } from '../lib/site.ts';
import { Foot } from './Foot.tsx';
import { FlowHome } from './FlowHome.tsx';
import { QuietHome } from './QuietHome.tsx';
import { Soon } from './Soon.tsx';

async function HomeBody() {
  const [quiet, flow] = await Promise.all([QuietHome({ home: true }), FlowHome()]);
  return <>{quiet}{flow}</>;
}

export function HomeView() {
  return (
    <>
      <header className="wrap board mast">
        <h1>{SITE_NAME}</h1>
        <p>감기나 미세먼지가 걱정되는 외출 전에, 덜 붐비는 시각을 골라요. <span className="lean">휴대폰을 기울이면 시간이 가요.</span></p>
      </header>
      <main>
        <Soon view={HomeBody()} />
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
