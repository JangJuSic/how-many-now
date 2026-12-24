import Link from 'next/link';
import { Suspense } from 'react';
import { ASKED, questionUrl } from '../lib/answers.ts';
import { SITE_NAME } from '../lib/site.ts';
import { askedBy, askedFirst, WHO, type Who } from '../lib/who.ts';
import { Foot } from './Foot.tsx';
import { QuietHome } from './QuietHome.tsx';
import { Tabs } from './Tabs.tsx';

export function HomeView({ who }: { who: Who }) {
  const { lead, why } = WHO[who];
  return (
    <>
      <header className="wrap mast">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <h1>AI가 조용하다던 그곳,<br />지금 몇 명?</h1>
        <Tabs on={who} />
        <p><b>{lead}</b> {why}</p>
      </header>
      <main>
        <Suspense
          key={who}
          fallback={<div className="wrap waiting"><p>AI 문장과 지금 사람 수를 불러오고 있어요</p><p className="late">평소보다 오래 걸리고 있어요. 서울시 자료가 늦게 오는 것 같아요.</p></div>}
        >
          <QuietHome who={who} />
        </Suspense>
        <section className="wrap list asked">
          <h2>AI에게 이렇게 물었어요</h2>
          <p className="more">GenRank.com이 여러 AI에게 매주 같은 질문을 하고 모은 답이에요. {WHO[who].tab}에 맞는 질문만 골랐어요.</p>
          <ul>
            {ASKED.filter((q) => askedBy(who, q.slug)).sort((a, b) => askedFirst(who, a.slug) - askedFirst(who, b.slug)).map((q) => (
              <li key={q.slug}>
                <Link href={`/ask/${q.slug}`} prefetch={false}>{q.text}</Link>
                <a href={questionUrl(q.slug)}>GenRank.com 원문</a>
              </li>
            ))}
          </ul>
        </section>
        <section className="wrap links">
          <Link href="/check">내가 받은 AI 답 확인하기<small>답을 붙여 넣으면 그 안의 서울 장소마다 지금 몇 명인지 알려드려요</small></Link>
          <Link href="/map">서울 지도로 보기<small>놀 곳 70곳의 지금과 12시간 뒤</small></Link>
        </section>
      </main>
      <Foot />
    </>
  );
}
