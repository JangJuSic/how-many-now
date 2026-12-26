import Link from 'next/link';
import { useState } from 'react';
import { findingOf, peakOf, sayAt, spotsOf, storyOf, valueAt } from '../../lib/board.ts';
import { clock, people } from '../../lib/crowd.ts';
import { dateline, josa, tellAi } from '../../lib/paper.ts';
import { findSpots, pathOf, type Spot } from '../../lib/spots.ts';
import { Picture } from '../Picture.tsx';
import { Share } from '../Share.tsx';
import type { App } from './app.ts';
import { AirStrip, count, Groups, inGroup, nothing, Origin, Search, type Group } from './parts.tsx';
import css from './screens.module.css';

/** AI의 말을 바로잡는 신문. 장소를 치면 기사가 바로 바뀐다. */
export function PaperScreen({ app }: { app: App }) {
  const { board, spot } = app;
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group>('전체');
  const { all, busy } = findingOf(board);
  const typed = query.trim();
  const found = typed ? findSpots(query) : spotsOf(board).filter(inGroup(board, group));
  const others = found.filter((s) => s !== spot);
  const none = !!typed && !found.length;
  const type = (text: string) => {
    setQuery(text);
    const [first] = findSpots(text);
    if (first) app.look(first.name);
  };
  return (
    <div className={css.in}>
      <header className={css.mast}><h1>오늘의 정정</h1><p>{dateline(board.now)}</p></header>
      <p className={css.tally}>
        {board.state === 'waiting' ? '사람 수를 받고 있습니다. AI의 말부터 보세요.'
          : board.state === 'down' ? '서울시 사람 수가 잠깐 안 옵니다. AI의 말과 원문은 볼 수 있습니다.'
          : !all ? '지금은 AI 답을 못 불러왔습니다. 사람 수는 볼 수 있습니다.'
          : <>AI가 조용하다던 {all}곳 가운데<br />{busy ? <ins>{busy}곳이 {board.hours.length ? `${board.hours.length}시간 안에` : '지금'} 붐빕니다</ins> : `${board.hours.length}시간 안에 붐비는 곳은 없습니다`}</>}
      </p>
      <Search id="find-story" label="장소를 치면 기사가 나와요" value={query} onChange={type} onEnter={() => (document.activeElement as HTMLElement | null)?.blur()} />
      {none ? <p className={css.none} aria-live="polite">‘{typed}’ {nothing}</p> : <Story key={spot.name} app={app} spot={spot} />}
      {!none && <h2 className={css.next}>{typed ? (others.length ? `함께 찾은 기사 ${others.length}곳` : '다른 기사는 없어요') : `${group === '전체' ? '다른 곳' : group} 기사 ${others.length}곳`}</h2>}
      {!typed && <Groups className={css.kinds} value={group} onPick={setGroup} />}
      <ul className={css.briefs}>
        {others.map((s) => {
          const story = storyOf(board, s);
          const told = board.told[s.name];
          return (
            <li key={s.name}>
              <button type="button" onClick={() => { setQuery(''); app.look(s.name); window.scrollTo(0, 0); }}>
                {s.name} {told && (story && story.kind !== 'keep' ? <del>“{told.claim}”</del> : `“${told.claim}”`)} {!story ? (board.state ? '' : '문 여는 때가 없거나 값이 없습니다') : story.kind === 'keep' ? (told ? '고칠 것이 없습니다' : '내내 여유롭습니다') : <ins>{story.turn}</ins>}
              </button>
              {told && <Origin url={told.url}>GenRank 원문</Origin>}
            </li>
          );
        })}
      </ul>
      <p className={css.src}>{board.measured && `사람 수는 ${clock(board.measured)}에 잰 값과 ${board.hours.length}시간 예측이에요. `}문이 열린 동안만 봐요. AI의 말은 GenRank.com에 실린 답이에요. AI는 보통 어떤 곳인지를 말했을 뿐이라, 그 말이 오늘도 맞는지만 봐요.</p>
    </div>
  );
}

function Story({ app, spot }: { app: App; spot: Spot }) {
  const { board } = app;
  const [copied, setCopied] = useState('');
  const story = storyOf(board, spot);
  const told = board.told[spot.name];
  const at = story ? story.worst ?? 0 : peakOf(board, spot);
  const value = valueAt(board, spot, at);
  const turn = story && (story.kind === 'keep' ? (told ? '고칠 것이 없습니다' : '내내 여유롭습니다') : story.turn);
  const path = pathOf(spot);
  const best = story?.best;
  const tell = async () => {
    try {
      await navigator.clipboard.writeText(tellAi({ ...told, name: spot.name, turn: turn!, peak: story!.peak, url: new URL(path, window.location.origin).href }));
      setCopied('복사했어요. AI에게 붙여 넣으세요');
    } catch {
      setCopied('복사하지 못했어요');
    }
  };
  return (
    <article className={css.story} aria-live="polite">
      <h2>
        {josa(spot.name, '은', '는')}
        {told && (story && story.kind !== 'keep' ? <del>“{told.claim}”</del> : <span>“{told.claim}”</span>)}
        {turn && (story.kind === 'keep' ? <span>{turn}</span> : <ins>{turn}</ins>)}
      </h2>
      {told
        ? <p>{told.ai}: “{told.text}” <Origin url={told.url}>GenRank.com “{told.source}” 원문</Origin> <span className={css.week}>({told.week})</span></p>
        : <p>바로잡을 AI의 말이 없어서 예측만 싣습니다.</p>}
      {story && value ? (
        <p>
          서울시 {at ? '예측으로는' : '자료로는'} {at ? `${sayAt(board, at)}에` : '지금'} 최대 {count(value.max)}, ‘{value.level}’입니다.{' '}
          {story.kind === 'keep' ? '' : best === undefined ? `${board.hours.length}시간 안에는 여유로운 때가 없습니다.` : best === null ? '지금은 여유롭습니다.' : `${sayAt(board, best)}에는 여유롭습니다.`}
          {spot.zone && ` (${spot.zone} 전체를 센 수)`}
        </p>
      ) : !board.state && <p>{value ? `${board.hours.length}시간 안에는 문을 여는 때가 없어서 사람 수를 견주지 않았습니다.` : '이곳의 사람 수를 못 불러왔습니다.'}</p>}
      {!board.state && <AirStrip app={app} spot={spot} at={at} />}
      {story && (
        <>
          <div className={css.send}>
            <Share path={path} text={`[오늘의 정정] ${josa(spot.name, '은', '는')} ${told ? `“${told.claim}”? ` : ''}${turn}. ${at ? sayAt(board, at) : '지금'} 최대 ${people(value!.max)}. (서울시 자료)`}>이 기사 보내기</Share>
          </div>
          <ul className={css.also}>
            {best && <li><a href={`/alarm/${encodeURIComponent(spot.slug)}?at=${best}`} download="plan.ics">{sayAt(board, best)} 알림</a></li>}
            {told && <li><Picture src={`${path}/card`} /></li>}
            {told && <li><button type="button" onClick={tell}>{copied || 'AI에게 알려 주기'}</button></li>}
            <li><Link href={`/place/${encodeURIComponent(spot.slug)}`} prefetch={false}>장소 자세히</Link></li>
          </ul>
        </>
      )}
    </article>
  );
}
