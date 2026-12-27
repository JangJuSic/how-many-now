import Link from 'next/link';
import { Suspense } from 'react';
import { ASKED, questionUrl } from '../lib/answers.ts';
import { crowdOf, type Board, type Visit } from '../lib/board.ts';
import { getBoard, getEarly, spotInPath, within } from '../lib/live.ts';
import { SITE_NAME } from '../lib/site.ts';
import { spotOf } from '../lib/spots.ts';
import { Foot } from './Foot.tsx';
import { Meetings } from './Meetings.tsx';
import { QuietHome } from './QuietHome.tsx';
import { FIRST_SCREEN, type ScreenKey } from './screens/app.ts';
import { Screens } from './screens/Screens.tsx';
import { Words } from './Words.tsx';

type Props = { /** 주소에 있는 장소 */ path?: string; /** 받은 순서 */ trip?: Visit[] };

/** 이만큼 기다려도 사람 수가 안 오면, 장소와 AI의 말을 먼저 보여주고 뒤에 채운다. */
const PATIENCE = 3000;

function Body({ board, path, trip }: Props & { board: Board }) {
  const first: ScreenKey = path ? 'paper' : trip ? 'route' : FIRST_SCREEN;
  const spot = path ? spotInPath(path, board.told)?.name : trip?.[0].name;
  const crowds = Object.fromEntries(Object.keys(board.zones).flatMap((slug) => {
    const crowd = crowdOf(board, { ...spotOf('경복궁')!, slug });
    return crowd ? [[slug, crowd]] : [];
  }));
  return (
    <>
      <Screens board={board} now={<><h1>{SITE_NAME}</h1><p>데이트나 가족 외출 전, 감기나 미세먼지, 날씨가 걱정된다면 덜 붐비는 시각과 공기, 날씨를 확인하세요.</p>{board.state ? <Words board={board} /> : <QuietHome home />}</>} first={first} spot={spot} trip={trip} />
      {!board.state && <Meetings crowds={crowds} now={board.now} />}
    </>
  );
}
const Late = async (props: Props) => <Body board={await getBoard()} {...props} />;

export async function HomeView(props: Props) {
  const board = await within(getBoard(), PATIENCE);
  return (
    <>
      <header className="wrap strip">
        <b>{props.path || props.trip ? <Link href="/">{SITE_NAME}</Link> : SITE_NAME}</b><span>감기나 미세먼지가 걱정되는 외출 전에</span>
      </header>
      <main>
        {board ? <Body board={board} {...props} /> : <Suspense fallback={<Body board={await getEarly()} {...props} />}><Late {...props} /></Suspense>}
        <details className="wrap fold asked">
          <summary>장소와 AI의 말은 어디서 가져왔나요?</summary>
          <p>GenRank.com은 여러 AI에게 매주 같은 질문을 하고 답을 모아요. 아래 질문의 답에서 서울의 놀 곳이 조용하거나 여유롭다고 쓴 문장을 찾았어요. 조용한지는 소리가 아니라 사람 수로 봐요. 감기를 막아 준다는 뜻은 아니에요.</p>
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
          <Link href="/quiet">AI가 조용하다고 쓴 문장 모두 보기<small>어느 AI가 어떤 질문에 쓴 말인지 나와요</small></Link>
        </section>
      </main>
      <Foot />
    </>
  );
}
