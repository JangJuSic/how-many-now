import Link from 'next/link';
import { weekName } from '../lib/answers.ts';
import { clock } from '../lib/crowd.ts';
import { getIssue, newsOf } from '../lib/issue.ts';
import { getAir } from '../lib/outing.ts';
import { Meetings } from './Meetings.tsx';
import { Paper } from './Paper.tsx';

/** 오늘의 정정 기사들. 주소에 장소가 있으면 그곳의 기사를 맨 앞에 싣는다. */
export async function PaperHome({ slug, name }: { slug?: string; /** 주소에 있는 장소의 이름 */ name?: string }) {
  const { found, crowds, articles } = await getIssue();
  if (!articles.length) {
    // AI의 말과 사람 수가 다 있는데 기사가 없으면, 말에 나온 곳이 모두 문을 닫은 때다.
    const shut = found?.said.length && Object.keys(crowds).length;
    return (
      <section className="wrap list">
        <h2>{shut ? '지금은 실을 기사가 없어요' : found ? '지금은 사람 수를 못 불러왔어요' : '지금은 AI 답을 못 불러왔어요'}</h2>
        <p>{shut ? 'AI가 조용하다던 곳이 모두 문을 닫았어요.' : found ? '서울시 자료가 잠깐 안 와요.' : 'GenRank.com 자료가 잠깐 안 와요.'} 조금 뒤에 <a href="/">다시 열어</a> 주세요. 그동안 <Link href="/map">서울 지도</Link>에서 장소를 찾을 수 있어요.</p>
      </section>
    );
  }
  const wrong = articles.filter((a) => a.report.kind === 'fix').length;
  const first = articles.find((a) => a.slug === slug) ?? articles[0];
  const hours = first.crowd.forecast.length;
  return (
    <div className="wrap paper">
      <p className="count">
        AI가 조용하다던 {articles.length}곳 가운데 {wrong ? <b>{wrong}곳은 {hours ? `${hours}시간 안에 붐빕니다` : '지금 붐빕니다'}</b> : <b>오늘 붐비는 곳은 없습니다</b>}
      </p>
      {name && first.slug !== slug && <p className="news">{name}의 기사는 지금 없어요. 문을 닫았거나 사람 수를 못 불러왔어요. 다른 기사를 보여드려요.</p>}
      <Paper key={first.slug} articles={articles} first={first.slug} air={(await getAir([first]))[first.slug]} />
      <Meetings crowds={crowds} now={Date.now()} />
      <div className="colophon">
        <p>{newsOf(found!)} <Link href="/quiet">AI가 조용하다고 쓴 곳 모두 보기</Link></p>
        <details className="fold">
          <summary>기사는 이렇게 써요</summary>
          <p>
            열 때마다 새로 써요. 사람 수는 {clock(first.crowd.at)}에 잰 값과 그 뒤 {hours}시간의 서울시 예측이고, 붐비는 정도도 서울시가 정한 네 단계예요. 문이 열려 있는 동안 ‘약간 붐빔’이나 ‘붐빔’이 되면 바로잡고, 내내 ‘여유’면 고칠 것이 없다고 써요.
            AI는 보통 어떤 곳인지를 말했을 뿐 오늘을 말한 것은 아니에요. 그래서 그 말이 오늘도 맞는지만 봐요. 조용한지는 소리가 아니라 사람 수로 보고, 덜 붐비는 때를 알려줄 뿐 감기를 막아 준다는 뜻은 아니에요.
            문장은 AI가 쓴 그대로이고, 출처는 GenRank.com이에요 ({weekName(found!.weeks.at(-1)!)}부터 {weekName(found!.weeks[0])}까지 측정).
          </p>
        </details>
      </div>
    </div>
  );
}
