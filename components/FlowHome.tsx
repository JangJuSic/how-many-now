import { allStops, getOuting, stopByKey } from '../lib/outing.ts';
import type { Stop } from '../lib/flow.ts';
import type { Who } from '../lib/who.ts';
import { Answers, Flow } from './Flow.tsx';
import { Meetings } from './Meetings.tsx';

/** AI 답을 못 받았을 때 예시로 넣는 곳 */
const EXAMPLE = ['경복궁', '서촌', '익선동'];

export async function FlowHome({ who }: { who: Who }) {
  const { answers, crowds, hours, times, said } = await getOuting(who);
  const example = EXAMPLE.map(stopByKey).filter((s): s is Stop => !!s && !!crowds[s.slug]);
  if (hours.length < 3 || (!answers.length && example.length < 2)) {
    return (
      <section className="wrap list">
        <h2>지금은 사람 수를 못 불러왔어요</h2>
        <p>서울시 자료가 잠깐 안 와요. 조금 뒤에 <a href={`/${who}`}>다시 열어</a> 주세요. 짐작한 숫자는 보여드리지 않아요.</p>
      </section>
    );
  }
  const props = { times, hours, crowds, places: allStops(crowds), now: Date.now() };
  return (
    <>
      <Meetings crowds={crowds} now={props.now} />
      <div className="wrap board">
        {answers.length ? <Answers answers={answers} {...props} /> : (
          <>
            <p className="which">지금은 AI 답을 못 불러왔어요. 예시로 세 곳을 넣었으니 갈 곳을 직접 바꿔 보세요.</p>
            <Flow {...props} stops={example} times={times.slice(0, example.length)} />
          </>
        )}
      </div>
      {said && said.all > 0 && (
        <section className="wrap list">
          <h2>{said.timed * 5 < said.all ? 'AI는 언제 가야 하는지 거의 말하지 않아요' : 'AI가 쓴 문장을 세어 봤어요'}</h2>
          <p className="fact">
            AI들의 답 {said.answers.toLocaleString('ko-KR')}개에서 서울의 놀 곳이 조용하거나 여유롭다고 쓴 문장을 <b>{said.all}개</b> 찾았어요.
            {' '}언제 가면 되는지까지 말한 문장은 <b>{said.timed}개</b>예요. 그래서 빠진 시각과 순서를 여기서 채워요.
          </p>
        </section>
      )}
    </>
  );
}
