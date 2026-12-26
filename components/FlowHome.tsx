import { allStops, getAir, getOuting, stopByKey } from '../lib/outing.ts';
import type { Stop } from '../lib/flow.ts';
import { Sources } from './Sources.tsx';
import { Answers, Flow } from './Flow.tsx';

/** AI 답을 못 받았을 때 예시로 넣는 곳 */
const EXAMPLE = ['경복궁', '서촌', '익선동'];

export async function FlowHome() {
  const { answers, crowds, hours, times, said } = await getOuting();
  const example = EXAMPLE.map(stopByKey).filter((s): s is Stop => !!s && !!crowds[s.slug]);
  if (hours.length < 3 || (!answers.length && example.length < 2)) {
    return (
      <section className="wrap list">
        <h2>지금은 사람 수를 못 불러왔어요</h2>
        <p>서울시 자료가 잠깐 안 와요. 조금 뒤에 <a href="/">다시 열어</a> 주세요. 짐작한 숫자는 보여드리지 않아요.</p>
      </section>
    );
  }
  const props = { times, hours, crowds, places: allStops(crowds), air: await getAir(answers[0]?.stops ?? example), now: Date.now() };
  return (
    <>
      <section className="wrap board so">
        <h2>{said && said.timed * 5 < said.all ? '언제 가면 되는지는 AI가 거의 말하지 않아요' : '붐비는 때만 비켜 가요'}</h2>
        <p>
          {said && said.all > 0 && <>AI들의 답 {said.answers.toLocaleString('ko-KR')}개에서 조용하거나 여유롭다고 쓴 문장 <b>{said.all}개</b> 중 언제 가라고 말한 것은 <b>{said.timed}개</b>예요. </>}
          그래서 AI가 추천한 세 곳을, 붐비는 때를 비켜 가는 순서로 바꿔 드려요.
        </p>
        {said && said.all > 0 && <p className="news"><Sources slugs={said.asked} /></p>}
      </section>
      <div className="wrap board">
        {answers.length ? <Answers answers={answers} {...props} /> : (
          <>
            <p className="which">지금은 AI 답을 못 불러왔어요. 예시로 세 곳을 넣었으니 갈 곳을 직접 바꿔 보세요.</p>
            <Flow {...props} stops={example} times={times.slice(0, example.length)} />
          </>
        )}
      </div>
    </>
  );
}
