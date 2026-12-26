import { useState } from 'react';
import { calmerOrder, inOrder, isShut, mostOf, sayAt, slotsOf, tick, tripQuery, valueAt, type At, type Visit } from '../../lib/board.ts';
import { josa } from '../../lib/paper.ts';
import { route } from '../../lib/flow.ts';
import { spotOf } from '../../lib/spots.ts';
import { Share } from '../Share.tsx';
import type { App } from './app.ts';
import { AirStrip, count, levelOf, toneOf, weatherOf } from './parts.tsx';
import css from './screens.module.css';

const LEFT = 44;
const WIDTH = 352;
const ROW = 42;
const HOUR = 3600e3;

/** 긴 이름은 뜻이 끊기지 않는 곳에서 줄을 바꾼다. */
const breaks = (name: string) => name.split(/(?=한강공원|한옥마을|디지털|박물관|독립공원|카페거리|대공원|입구역|형무소|로데오|케이블카|녹지광장|종합운동장|꿈의숲|터미널|가구거리|사거리역|거리역)/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]));

/** 글자가 그림 밖으로 나가지 않는 가로 자리 */
const inside = (x: number, text: string) => Math.min(x, WIDTH - 2 - [...text].reduce((w, c) => w + (/[가-힣]/.test(c) ? 12.4 : /[ ,]/.test(c) ? 4 : 8), 0) / 2);

/** 몇 시에 어디로 가는지 그린 그림. 칸을 누르면 시각이, 이름을 누르면 장소가 바뀐다. */
export function RouteScreen({ app }: { app: App }) {
  const { board, trip, spot } = app;
  const [said, setSaid] = useState<{ text: string; trip: Visit[] }>();
  const visits = inOrder(trip);
  const own = visits.find((v) => v.name === spot.name) ?? visits[0];
  const better = calmerOrder(board, trip);
  const shut = visits.find((v) => isShut(board, spotOf(v.name)!, v.at));
  const busy = visits.filter((v) => ['약간 붐빔', '붐빔'].includes(levelOf(board, spotOf(v.name)!, v.at)));

  const title = said && said.trip === trip ? said.text
    : !visits.length ? '갈 곳을\n담아 주세요'
    : shut ? `${sayAt(board, shut.at)}에는\n${josa(shut.name, '이', '가')} 닫혀 있어요`
    : busy.length === 1 ? `이 순서로 가면\n${josa(busy[0].name, '은', '는')} ${levelOf(board, spotOf(busy[0].name)!, busy[0].at)}이에요`
    : busy.length ? `이 순서로 가면\n${busy.length}곳이 붐빌 때예요`
    : '이 순서로 가면\n붐비는 때를 비켜 가요';

  const rows: At[] = [0, ...board.hours];
  const wide = (WIDTH - LEFT) / Math.max(1, trip.length);
  const xOf = (i: number) => LEFT + wide * (i + 0.5);
  const yOf = (at: At) => {
    const i = at ? board.hours.findIndex((h) => at >= h && at < h + HOUR) + 1 : 0;
    return (i + (at % HOUR ? 0.5 : 0)) * ROW + 15;
  };
  const points = visits.map((v) => ({ x: xOf(trip.indexOf(v)), y: yOf(v.at) }));

  const move = (name: string, at: At) => { app.look(name); app.move(name, at); };
  const replace = (i: number) => app.askPlace({
    title: trip[i] ? `${trip[i].name} 대신 어디로 갈까요?` : '어디로 갈까요?',
    current: trip[i]?.name,
    at: () => trip[i]?.at ?? free,
    taken: trip.filter((_, k) => k !== i).map((v) => v.name),
    done: (name) => {
      app.look(name);
      if (trip[i]) return app.setTrip(trip.map((v, k) => (k === i ? { ...v, name } : v)));
      app.setTrip([...trip, { name, at: free }]);
      app.askTime(name, free, (at) => app.setTrip([...trip, { name, at }]));
    },
  });
  const slots = slotsOf(board);
  const free = slots.find((at) => at && at >= Math.max(0, ...trip.map((v) => v.at)) + 2 * HOUR) ?? slots.find((at) => at && !trip.some((v) => v.at === at)) ?? 0;
  const last = board.hours.at(-1);

  if (board.state) return <div className={css.in}><h1>{board.state === 'waiting' ? '사람 수를\n받고 있어요' : '사람 수가\n잠깐 안 와요'}</h1><p className={css.lead}>서울시 값이 와야 순서를 그릴 수 있어요. 짐작한 숫자는 보여드리지 않아요.</p></div>;
  return (
    <div className={css.in}>
      <h1 className={css.title} aria-live="polite">{title}</h1>
      {own && <AirStrip app={app} spot={spotOf(own.name)!} at={own.at} />}
      {app.note && <p className={css.hint} data-stop aria-live="polite">{app.note}</p>}
      {trip.length < 3 && <button type="button" className={css.add} onClick={() => replace(trip.length)}>장소 넣기</button>}
      {trip.length > 0 && (
        <>
          <div className={css.heads} style={{ gridTemplateColumns: `repeat(${trip.length}, 1fr)` }}>
            {trip.map((v, i) => <button key={v.name} type="button" className={css.stop} aria-label={`${v.name}, 다른 장소로 바꾸기`} onClick={() => replace(i)}><span>{breaks(v.name)}</span></button>)}
            {trip.map((v) => <button key={v.name} type="button" className={css.at} aria-label={`${v.name} 가는 시각 ${sayAt(board, v.at)}, 바꾸기`} onClick={() => app.askTime(v.name, v.at, (at) => move(v.name, at))}>{sayAt(board, v.at)}</button>)}
          </div>
          <svg className={css.map} viewBox={`0 0 ${WIDTH} ${ROW * (rows.length - 1) + 44}`} role="group" aria-label="시각마다 붐비는 정도와 가는 순서">
            {rows.map((at) => <text key={at} className={css.hour} data-on={visits.some((v) => (v.at ? v.at - (v.at % HOUR) : 0) === at) || undefined} x="2" y={yOf(at) + 5}>{at ? tick(at) : '지금'}</text>)}
            {trip.map((v, i) => {
              const s = spotOf(v.name)!;
              return rows.map((at) => {
                const value = valueAt(board, s, at);
                const w = (wide - 14) * (0.35 + 0.65 * ((value?.max ?? 0) / mostOf(board, s)));
                return <rect key={`${v.name} ${at}`} className={toneOf(board, s, at)} x={xOf(i) - w / 2} y={yOf(at) - 13} width={w} height={at === last ? 28 : ROW - 5} rx="7" />;
              });
            })}
            {trip.map((v, i) => slots.map((at) => {
              const s = spotOf(v.name)!;
              const value = valueAt(board, s, at);
              const tall = at ? ROW / 2 : ROW;
              return (
                <rect
                  key={`${v.name} ${at}`} className={css.cell} x={xOf(i) - wide / 2} y={yOf(at) - ROW / 4} width={wide} height={tall} role="button" tabIndex={0}
                  aria-label={`${sayAt(board, at)} ${v.name}, ${levelOf(board, s, at)}${value ? `, ${count(value.max)}` : ''}`}
                  onClick={() => move(v.name, at)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); move(v.name, at); } }}
                />
              );
            }))}
            {points.length > 1 && <path className={css.way} d={route(points)} />}
            {visits.map((v, i) => {
              const s = spotOf(v.name)!;
              const weather = weatherOf(app, s, v.at);
              const label = `${levelOf(board, s, v.at)}${weather ? `, ${weather.sky === '구름 많음' ? '구름' : weather.sky} ${weather.temp}도` : ''}`;
              return (
                <g key={v.name} className={css.dot} data-own={v === own || undefined}>
                  <circle cx={points[i].x} cy={points[i].y} r="13" /><text x={points[i].x} y={points[i].y + 5.5}>{i + 1}</text>
                  <text className={css.label} x={inside(points[i].x, label)} y={points[i].y + 27}>{label}</text>
                </g>
              );
            })}
          </svg>
          <p className={css.src}>넓을수록 사람이 많고 진할수록 붐벼요. 회색은 문 닫은 때예요. 칸이나 시각을 누르면 가는 시각이, 이름을 누르면 장소가 바뀌어요.</p>
          <div className={css.does}>
            {better && <button type="button" className={css.strong} onClick={() => { app.setNote(''); app.setTrip(better.trip); setSaid({ trip: better.trip, text: `순서만 바꾸면\n${better.level} ${better.from}곳에서 ${better.to}곳으로` }); }}>덜 붐비게 바꾸기</button>}
            <Share path={`/?${tripQuery(board, trip)}`} text={`${visits.map((v, i) => `${i + 1}. ${sayAt(board, v.at)} ${v.name} (${levelOf(board, spotOf(v.name)!, v.at)})`).join('\n')}\n서울시 예측으로 고른 순서야.`}>이 순서 보내기</Share>
            {visits[0].at > 0 && <a href={`/alarm?${tripQuery(board, trip)}`} download="plan.ics">1시간 전 알림</a>}
          </div>
          <p className={css.src}>{last && `서울시가 12시간 뒤까지만 예측해서 ${sayAt(board, last)}까지 나와요. `}30분은 앞 정시와 같은 값이고, 이동 시간은 넣지 않았어요.</p>
        </>
      )}
    </div>
  );
}
