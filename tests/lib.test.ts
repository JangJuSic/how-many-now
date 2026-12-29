import { bestOrder, betterStart, compare, countLevels, firstChange, levelsIn, scoreOf, firstTimes, hoursOf, nearestThree, planQuery, readPlan, sayLevels, valuesOf, visitAt, type Stop } from '../lib/flow.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { about, LEVELS, parseLive, people, clock } from '../lib/crowd.ts';
import { agesAt, calmerOrder, findingOf, firstTrip, fitTrip, leadOf, moveVisit, packCrowds, readTrip, sayAt, signOf, slotsOf, tripQuery, valueAt, type Board } from '../lib/board.ts';
import { findSpots, pathOf, spotByPath, spotOf, SPOTS, spotSaid } from '../lib/spots.ts';
import { exactMatch, nearbyFun, partialMatches, placeBySlug, slugOf } from '../lib/search.ts';
import { countPicks, weekLabel } from '../lib/questions.ts';
import { busyByHour, mentioned, missedByAi } from '../lib/findings.ts';
import type { Crowd, Level } from '../lib/crowd.ts';
import { PLACES } from '../lib/places.ts';
import { quietQuotes } from '../lib/quotes.ts';
import { collect, entityUrl, readWeek } from '../lib/answers.ts';
import { DOOR_NAMES, doorsAt } from '../lib/doors.ts';
import { airOf, skyAt } from '../lib/air.ts';
import { alarmFile } from '../lib/alarm.ts';
import { NOBODY, overText, phraseIn, seatsFor, signFor, stepAside, unitOf } from '../lib/cover.ts';
import { calmAt, calmerNear, claimIn, figures, nextCalm, standing, stepsOf, unitFor, whenTrue } from '../lib/stage.ts';
import { dustAt, readDusts } from '../lib/dust.ts';
import { adviceOf, legsOf } from '../lib/leave.ts';
import { byClarity, claimOf, clip, josa, report, tellAi } from '../lib/paper.ts';

const real = () => JSON.parse(readFileSync(new URL('./fixtures/gwanghwamun.json', import.meta.url), 'utf8'));
const now = Date.parse('2026-12-24T06:33:00+09:00');
const NAME = '광화문·덕수궁';

test('실제 응답에서 사람 수, 시각, 먼지, 예측을 읽는다', () => {
  const r = parseLive(real(), NAME, now);
  assert.ok(r.ok);
  assert.deepEqual([r.live.min, r.live.max, r.live.level], [5000, 5500, '여유']);
  assert.equal(clock(r.live.at), '오전 6:05');
  assert.equal(r.live.dust?.value, 43);
  assert.equal(r.live.forecast.length, 12);
  assert.equal(r.live.ages?.length, 8);
  assert.equal(r.live.visitors, 81);
  assert.deepEqual([r.live.weather?.temp, r.live.weather?.rain, r.live.weather?.sunset], [2.5, '비 또는 눈 소식이 없어요.', '17:19']);
  assert.deepEqual([r.live.coarse?.label, r.live.coarse?.value, clock(r.live.coarse!.at)], ['보통', 56, '오전 6:30']);
});

test('다른 곳의 값은 보여주지 않는다', () => {
  assert.deepEqual(parseLive(real(), '서울숲공원', now), { ok: false, reason: 'wrong-place' });
});

test('오래된 값, 빈 값, 오류 응답을 구분한다', () => {
  const old = parseLive(real(), NAME, now + 3 * 3600_000);
  assert.ok(!old.ok && old.reason === 'old' && old.at);
  const empty = real();
  empty.CITYDATA.LIVE_PPLTN_STTS = [];
  assert.deepEqual(parseLive(empty, NAME, now), { ok: false, reason: 'empty' });
  assert.deepEqual(parseLive({ RESULT: { 'RESULT.CODE': 'ERROR-500' } }, NAME, now), { ok: false, reason: 'failed' });
});

test('먼지가 점검 중이면 비워 둔다', () => {
  const d = real();
  d.CITYDATA.WEATHER_STTS[0].PM25 = '점검중';
  const r = parseLive(d, NAME, now);
  assert.ok(r.ok && r.live.dust === undefined);
});

test('사람 수를 읽기 쉽게 쓴다', () => {
  assert.equal(people(8000), '8,000명');
  assert.equal(people(15000), '1만 5,000명');
  assert.equal(people(40000), '4만 명');
  assert.equal(about({ min: 500, max: 600 }), '약 500명');
  assert.equal(about({ min: 0, max: 100 }), '100명 이하');
});

test('121곳의 주소가 겹치지 않고 되돌아온다', () => {
  assert.equal(PLACES.length, 121);
  assert.equal(new Set(PLACES.map(slugOf)).size, 121);
  for (const p of PLACES) assert.equal(placeBySlug(slugOf(p)), p);
});

test('이름과 다른 이름으로 찾고, 없는 곳은 넘겨짚지 않는다', () => {
  assert.equal(exactMatch('서울 숲')?.place.name, '서울숲공원');
  assert.deepEqual([exactMatch('N서울타워')?.place.name, exactMatch('N서울타워')?.from], ['남산공원', 'N서울타워']);
  assert.equal(exactMatch('별마당 도서관 (Starfield Library)')?.from, '별마당 도서관');
  assert.equal(exactMatch('아르떼뮤지엄 (여러 지점)'), undefined);
  assert.equal(exactMatch('불국사'), undefined);
  assert.equal(partialMatches('불국사').length, 0);
  assert.ok(partialMatches('한강').length >= 8);
});

test('가까운 곳에 역은 넣지 않는다', () => {
  const near = nearbyFun(exactMatch('서울숲')!.place, 5);
  assert.equal(near.length, 5);
  assert.ok(near.every((n) => n.place.fun && n.km > 0.3));
});

test('AI 수를 세고 주차를 쓴다', () => {
  const r = (model_id: string, names: string[], status = 'ok') => ({
    model_id, status, entities: names.map((name, i) => ({ name, rank: i + 1 })),
  });
  const p = countPicks({ week_start: '2026-12-20', responses: [r('a', ['경복궁', '불국사']), r('b', ['경복궁']), r('c', [], 'failed')] })!;
  assert.equal(p.total, 2);
  assert.deepEqual(p.picks.map((x) => [x.name, x.ais, !!x.match]), [['경복궁', 2, true], ['불국사', 1, false]]);
  assert.equal(weekLabel('2026-12-20'), '2026-52 주');
  assert.equal(weekLabel('2026-12-27'), '2026-53 주');
});

test('온라인과 끝난 행사는 빼고, 먼저 끝나는 것부터 보여준다', () => {
  const r = parseLive(real(), NAME, now);
  assert.ok(r.ok);
  assert.deepEqual(r.live.events.map((e) => e.until), ['2026-12-27', '2027-03-28']);
  const d = real();
  d.CITYDATA.EVENT_STTS[1].URL = 'javascript:alert(1)';
  const bad = parseLive(d, NAME, now);
  assert.ok(bad.ok && bad.live.events.length === 1);
});

test('붐비는 곳을 시각마다 세고, AI 답에 없는 곳을 찾는다', () => {
  const c = (max: number, level: Level, later: Level) =>
    ({ min: max, max, level, at: 0, forecast: [{ at: 5, min: max, max, level: later }] });
  const dots = [
    { slug: 'a', crowd: c(900, '여유', '붐빔') },
    { slug: 'b', crowd: c(500, '약간 붐빔', '보통') },
  ];
  assert.deepEqual(busyByHour(dots, [null, 5]), [{ at: null, busy: 1, total: 2 }, { at: 5, busy: 1, total: 2 }]);
  assert.equal(missedByAi(dots, new Set(['b']), null)?.rank, 2);
  assert.equal(missedByAi(dots, new Set(), null), undefined);
});

test('조금 다르게 쓴 이름도 AI 답에 나온 것으로 친다', () => {
  const place = PLACES.find((p) => p.name === '명동 관광특구')!;
  assert.equal(mentioned(place, ['명동거리']), true);
  assert.equal(mentioned(place, ['서울숲', '북촌한옥마을']), false);
});

const quoted = (answer: string) => quietQuotes(answer).map((q) => [q.place, q.word]);

test('AI 답에서 조용하다고 쓴 문장과 그 장소를 찾는다', () => {
  assert.deepEqual(quoted('- **서촌마을**\n  - **추천 이유:** 고즈넉한 골목을 천천히 걷기 좋습니다.'), [['서촌', '고즈넉']]);
  assert.deepEqual(quoted('* 정동길은 조용한 산책 데이트에 잘 맞는 길입니다.[2]'), [['덕수궁길·정동길', '조용']]);
  assert.equal(quietQuotes('* 정동길은 조용한 산책 데이트에 잘 맞는 길입니다.[2]')[0].text, '정동길은 조용한 산책 데이트에 잘 맞는 길입니다.');
});

test('조용하다는 뜻이 아니거나 어느 곳인지 헷갈리면 쓰지 않는다', () => {
  for (const answer of [
    '- **서울숲**: 커플들 사이에서 조용히 알려진 정원도 들러 보세요.',
    '- **경복궁**: 조용한 분위기를 원하시면 다른 곳도 알려드릴게요.',
    '- **국립중앙박물관**: 반나절 정도 잡으면 여유롭게 볼 수 있습니다.',
    '- **낙산공원**: 대학로 근처에 있는 고즈넉한 성곽길입니다.',
    '- **해인사**: 산사의 고즈넉한 분위기를 느낄 수 있습니다.',
    '- 경복궁과 서울숲은 모두 조용하게 걷기 좋은 곳입니다.',
    '- **성수동**: 요즘 뜨는 곳입니다. 한남동은 조금 더 차분하고 조용한 편이에요.',
    '- 서울 근교 청계산 자락에 자리해 여유로운 산책을 하기 좋습니다.',
    '- **작은 미술관 (종로)**: 조용히 작품을 보며 쉬기 좋은 곳입니다.',
    '- **N서울타워**: 붐빕니다. 조용하고 정겨운 남산골한옥마을을 추천합니다.',
    '인사동 거리 | 전통 공예품과 기념품 | 고즈넉한 분위기',
  ]) assert.deepEqual(quoted(answer), [], answer);
});

test('같은 AI가 여러 주에 되풀이한 문장은 새것 하나만 남긴다', () => {
  const week = (week_start: string) => readWeek('places-best-general', {
    week_start,
    models: [{ model_id: 'a', name: '가 AI' }],
    responses: [
      { model_id: 'a', status: 'ok', response_text: '- 정동길은 조용한 산책에 잘 맞는 길입니다.' },
      { model_id: 'b', status: 'failed', response_text: '- 정동길은 조용한 산책에 잘 맞는 길입니다.' },
    ],
  })!;
  const all = collect([week('2026-12-13'), week('2026-12-20')]);
  assert.deepEqual([all.answers, all.weeks.length, all.said.length], [2, 2, 1]);
  assert.deepEqual([all.said[0].ai, all.said[0].week], ['가 AI', '2026-12-20']);
  assert.equal(readWeek('places-best-general', {}), undefined);
});

test('무대의 사람 수는 자료를 따르고, 여유로운 때로 옮긴다', () => {
  const r = parseLive(real(), NAME, now);
  assert.ok(r.ok);
  const unit = unitFor(r.live);
  assert.equal(figures(r.live, unit), Math.round(r.live.min / unit));
  assert.equal(standing('붐빔', 40).size, 40);
  assert.equal(stepsOf(r.live).length, 13);
  assert.ok(calmAt(r.live, null, NAME));
  const calm = nextCalm(r.live, 6, NAME);
  assert.ok(calm >= 0 && calmAt(r.live, stepsOf(r.live)[calm], NAME));
});

test('여유로운 때에는 아무도 글자를 가리지 않고, 사람 수는 자리를 옮겨도 그대로다', () => {
  const r = parseLive(real(), NAME, now);
  assert.ok(r.ok);
  const over = overText(signFor(phraseIn('도심 한가운데서 조용히 산책하기 좋습니다.', '조용')));
  const unit = unitOf(r.live, over);
  let standing = NOBODY;
  for (const c of [r.live, ...r.live.forecast]) {
    const count = Math.round(c.min / unit);
    standing = stepAside(standing, seatsFor(c.level, count, over));
    const seats = standing.filter((s) => s >= 0);
    assert.equal(seats.length, count);
    assert.equal(new Set(seats).size, count);
    if (c.level === '여유') assert.ok(!seats.some((s) => over[s]));
  }
  assert.ok([...seatsFor('붐빔', 60, over)].every((s) => over[s]));
});

test('그림에 세우는 말은 AI 문장에서 그대로 가져온다', () => {
  assert.deepEqual(phraseIn('도심 한가운데서 조용히 산책하기 좋습니다. 밤도 좋아요.', '조용'), { words: ['조용히', '산책하기', '좋습니다.'], cut: false });
  assert.deepEqual(phraseIn('전시 설명이 잘 되어 있고 붐비지 않는 편이에요.', '붐비지 않').words[0], '붐비지');
});

test('제목과 출처 번호를 떼고 문장만 남긴다', () => {
  assert.equal(quietQuotes('- **더현대 서울:** 실내 정원에서 여유롭게 시간을 보내기 좋습니다.')[0].text, '실내 정원에서 여유롭게 시간을 보내기 좋습니다.');
  assert.equal(quietQuotes('- **서울숲**은 여유롭게 걷기 좋은 곳입니다.')[0].text, '서울숲은 여유롭게 걷기 좋은 곳입니다.');
  assert.equal(quietQuotes('- 서순라길은 돌담길 따라 걷는 조용한 산책로 1 .')[0].text, '서순라길은 돌담길 따라 걷는 조용한 산책로.');
});

test('붐빌 때는 같은 시각에 더 한적한 가까운 곳 하나를 고른다', () => {
  const at = now + 3600e3;
  const crowd = (level: Level) => ({ min: 100, max: 200, level: '붐빔' as Level, at: now, forecast: [{ at, min: 100, max: 200, level }] });
  const crowds = { a: crowd('약간 붐빔'), b: crowd('보통'), c: crowd('여유') };
  const near = [{ slug: 'a', name: '가', km: 0.5 }, { slug: 'b', name: '나', km: 1 }, { slug: 'c', name: '다', km: 2 }, { slug: 'x', name: '없음', km: 0.1 }];
  const here = { min: 300, max: 400, level: '붐빔' as Level };
  assert.equal(calmerNear(near, crowds, at, here)?.slug, 'c');
  assert.equal(calmerNear(near.slice(0, 2), crowds, at, here)?.slug, 'b');
  assert.equal(calmerNear(near.slice(0, 1), crowds, at, here), undefined);
  assert.equal(calmerNear(near, crowds, null, here), undefined);
  // 단계가 낮아도 사람 수가 더 적지 않으면 권하지 않는다.
  assert.equal(calmerNear(near, crowds, at, { ...here, max: 200 }), undefined);
  assert.equal(claimIn('길은 “조용하고, 차분한” 곳', '조용'), '조용하고');
});

test('약속 알림은 1시간 전에 울리고, 열면 그 시각의 화면으로 간다', () => {
  const at = Date.parse('2026-12-24T20:00:00+09:00');
  const file = alarmFile({ name: '광화문, 덕수궁', url: `https://example.com/place/a?at=${at}`, at, now });
  assert.match(file, /DTSTART:20261224T110000Z\r\n/);
  assert.match(file, /TRIGGER:-PT60M/);
  assert.match(file, /SUMMARY:광화문\\, 덕수궁 가기/);
  assert.match(file, new RegExp(`URL:https://example.com/place/a\\?at=${at}`));
});

test('지난주에도 나온 문장은 새 문장으로 세지 않는다', () => {
  const said = (week: string, text: string) => ({ slug: 'places-best-general', week, answers: [{ ai: 'A', text, entities: [] }] });
  const same = '- **서울숲**: 조용히 산책하기 좋은 곳이에요.';
  const found = collect([said('2026-12-13', same), said('2026-12-20', `${same}\n- **노들섬**: 여유롭게 야경 보며 걷기 좋아요.`)]);
  assert.equal(found.said.length, 2);
  assert.equal(found.fresh, 1);
});

const MORNING = Date.parse('2026-12-24T07:20:00+09:00');
const oclock = (h: number) => Date.parse(`2026-12-24T${String(h).padStart(2, '0')}:00:00+09:00`);
const day = (levels: Level[], from = 12): Crowd => ({ min: 100, max: 200, level: '여유', at: MORNING, forecast: levels.map((level, i) => ({ at: oclock(from + i), min: 100 * (i + 1), max: 100 * (i + 1), level })) });
const at3 = (slug: string, lng: number): Stop => ({ slug, key: slug, name: slug, lat: 37.5, lng });
const THREE = [at3('가', 127), at3('나', 127.01), at3('다', 127.03)];

test('가능한 순서를 모두 견줘 붐빔이 가장 적은 순서를 고른다', () => {
  const crowds = { 가: day(['붐빔', '여유', '여유']), 나: day(['여유', '붐빔', '여유']), 다: day(['여유', '여유', '붐빔']) };
  const times = [12, 13, 14].map(oclock);
  assert.equal(sayLevels(valuesOf(THREE, crowds, [0, 1, 2], times)), '세 곳 다 붐벼요');
  const best = bestOrder(THREE, crowds, times);
  assert.deepEqual(best.counts, [0, 0, 0, 0, 0, 0, 3]);
  // 똑같이 여유로운 두 순서(나다가, 다가나) 중 덜 움직이는 쪽
  assert.deepEqual(best.order, [2, 0, 1]);
  assert.deepEqual(firstChange([0, 3, 0, 0, 0], levelsIn(best.counts)), { level: '붐빔', from: 3, to: 0 });
  assert.ok(compare(best.counts, [0, 0, 0, 1, 0, 0, 2]) < 0);
});

test('순서를 바꿔도 나아지지 않으면 나아졌다고 하지 않는다', () => {
  const same = day(['붐빔', '붐빔', '붐빔', '보통', '보통', '보통']);
  const crowds = { 가: same, 나: same, 다: same };
  const times = [12, 13, 14].map(oclock);
  const counts = scoreOf(THREE, crowds, [0, 1, 2], times);
  const best = bestOrder(THREE, crowds, times);
  assert.equal(compare(best.counts, counts), 0);
  assert.deepEqual(best.order, [0, 1, 2]);
  // 세 시간 안에서 늦추면 줄어든다.
  assert.equal(betterStart(THREE, crowds, [12, 13, 14, 15, 16, 17].map(oclock), times, counts)?.shift, 3);
  // 값이 없는 곳은 여유로운 곳으로 세지 않는다.
  assert.equal(countLevels(valuesOf(THREE, { 가: same }, [0, 1, 2], times))[0], 2);
});

test('나들이 시각은 오전 7시 뒤만 쓰고, 늦은 밤에는 내일 아침으로 넘어간다', () => {
  const next = (from: number) => ({ ...day([]), forecast: Array.from({ length: 12 }, (_, i) => ({ at: oclock(0) + (from + i) * 3600e3, min: 1, max: 1, level: '여유' as Level })) });
  assert.deepEqual(hoursOf([next(8)]).length, 12);
  assert.deepEqual(firstTimes(hoursOf([next(8)]), 14, 3), [14, 16, 18].map(oclock));
  assert.deepEqual(firstTimes(hoursOf([next(17)]), 14, 3), [17, 19, 21].map(oclock));
  assert.deepEqual(hoursOf([next(22)]), [31, 32, 33].map((h) => oclock(0) + h * 3600e3));
});

test('가까운 세 곳을 답에 나온 순서 그대로 고르고, 계획 주소는 다시 읽힌다', () => {
  const far = at3('라', 127.5);
  assert.deepEqual(nearestThree([THREE[2], far, THREE[0], THREE[1]], 12)?.map((s) => s.slug), ['다', '가', '나']);
  assert.equal(nearestThree([THREE[0], THREE[1], far], 12), undefined);
  const times = [14, 16, 18].map(oclock);
  const query = new URLSearchParams(planQuery(THREE, [2, 0, 1], times));
  assert.deepEqual(readPlan(query.get('p'), query.get('t'), MORNING), { keys: ['다', '가', '나'], times });
  assert.equal(readPlan('가,나', `${times[1]},${times[0]}`, MORNING), undefined);
  assert.equal(readPlan('가,가', `${times[0]},${times[1]}`, MORNING), undefined);
  assert.equal(readPlan('가,나', `${times[0]},${times[1]}`, MORNING + 3 * 86400e3), undefined);
});

test('AI 답의 장소는 답에 나온 순서대로 읽는다', () => {
  const week = readWeek('places-best-general', { week_start: '2026-12-20', models: [], responses: [{ model_id: 'a', status: 'ok', response_text: '답', entities: [{ slug: 'b', name: '나', rank: 2 }, { slug: 'a', name: '가', rank: 1 }] }] });
  assert.deepEqual(week?.answers[0].entities.map((e) => e.name), ['가', '나']);
});

const on = (date: string, h: number) => Date.parse(`${date}T${String(h).padStart(2, '0')}:00:00+09:00`);

test('문 닫은 시각, 쉬는 날, 입장이 끝난 시각을 안다', () => {
  const state = (name: string, date: string, h: number) => doorsAt(name, on(date, h)).state;
  // 목요일은 5시 30분, 토요일은 9시에 닫는다.
  assert.equal(state('국립중앙박물관', '2026-12-24', 16), 'open');
  assert.equal(state('국립중앙박물관', '2026-12-24', 18), 'closed');
  assert.equal(state('국립중앙박물관', '2026-12-26', 18), 'open');
  // 경복궁은 화요일, 창덕궁은 월요일에 쉰다. 입장은 4시에 끝난다.
  assert.equal(state('경복궁', '2026-12-29', 11), 'closed');
  assert.equal(state('경복궁', '2026-12-28', 11), 'open');
  assert.equal(state('경복궁', '2026-12-24', 16), 'closed');
  assert.equal(state('창덕궁·종묘', '2026-12-28', 11), 'closed');
  assert.equal(state('종묘', '2026-12-28', 11), 'open');
  assert.equal(state('익선동', '2026-12-24', 22), 'free');
  assert.equal(state('세빛섬', '2026-12-24', 14), 'unsure');
  // 확인한 겨울 시간이 끝나면 아는 척하지 않는다.
  assert.equal(state('경복궁', '2027-02-01', 11), 'unsure');
});

test('여는 시간 이름표가 모두 앱에 있는 장소를 가리킨다', () => {
  for (const name of DOOR_NAMES) assert.ok(exactMatch(name), name);
});

test('붐비더라도 문 연 때에 가는 순서를 고른다', () => {
  const stops = [at3('국립중앙박물관', 127), at3('나', 127.01), at3('다', 127.03)];
  // 박물관은 2시에 가장 붐비고 6시에 여유롭지만, 6시에는 닫혀 있다.
  const museum = day(['보통', '보통', '붐빔', '붐빔', '붐빔', '보통', '여유']);
  const crowds = { 국립중앙박물관: museum, 나: day(Array(7).fill('보통')), 다: day(Array(7).fill('보통')) };
  const times = [14, 16, 18].map(oclock);
  const best = bestOrder(stops, crowds, times);
  assert.notEqual(best.order[2], 0);
  assert.equal(best.counts[0], 0);
  assert.equal(scoreOf(stops, crowds, [1, 2, 0], times)[0], 1);
});

test('칸을 누르면 그곳에 가는 시각이 바뀌고 순서는 이른 시각부터다', () => {
  const [a, b, c, d] = [13, 15, 17, 19];
  // 빈 시각으로 옮기면 뒤로 간다
  assert.deepEqual(visitAt([0, 1, 2], [a, b, c], 0, d), { order: [1, 2, 0], times: [b, c, d] });
  // 다른 곳에 가던 시각이면 둘이 맞바꾼다
  assert.deepEqual(visitAt([0, 1, 2], [a, b, c], 0, c), { order: [2, 1, 0], times: [a, b, c] });
  // 이미 그 시각이면 그대로다
  assert.deepEqual(visitAt([2, 1, 0], [a, b, c], 1, b), { order: [2, 1, 0], times: [a, b, c] });
});

test('GenRank 장소 링크는 열리는 것을 확인한 쪽으로만 보낸다', () => {
  assert.equal(decodeURIComponent(entityUrl('더현대-서울')!), 'https://www.genrank.com/ko-kr/e/여의도-더현대-서울');
  assert.equal(entityUrl('반포대교-달빛무지개분수'), undefined);
  assert.equal(entityUrl('constructor'), undefined);
});

test("AI의 말이 언제 맞는지는 '여유'인 시간만 센다", () => {
  const at = Date.parse('2026-12-24T17:00:00+09:00');
  const crowd = (now: Level, ...rest: Level[]) => ({ min: 1, max: 2, level: now, at, forecast: rest.map((level, i) => ({ min: 1, max: 2, level, at: at + (i + 1) * 3600e3 })) });
  assert.deepEqual(whenTrue(crowd('붐빔', '보통', '여유', '여유', '보통'), '이태원'), ['지금은 아니에요.', '오후 7시부터 맞아요.', '4시간 중 여유로운 때는 2시간 (서울시 예측)']);
  assert.deepEqual(whenTrue(crowd('여유', '여유', '붐빔'), '이태원').slice(0, 2), ['지금은 맞는 말이에요.', '오후 7시부터는 아니에요.']);
  assert.equal(whenTrue(crowd('붐빔', '보통'), '이태원')[1], '1시간 안에는 맞는 때가 없어요.');
  assert.equal(whenTrue(crowd('붐빔', ...Array<Level>(6).fill('보통'), '여유'), '이태원')[1], '내일 밤 12시부터 맞아요.');
  assert.deepEqual(whenTrue(crowd('여유'), '이태원'), ['지금은 맞는 말이에요.']);
  // 문 닫은 곳은 사람이 적어도 맞는 때로 세지 않는다
  const night = { ...crowd('여유', '여유'), at: Date.parse('2026-12-24T23:00:00+09:00') };
  assert.equal(whenTrue({ ...night, forecast: [{ ...night.forecast[0], at: night.at + 3600e3 }] }, '국립중앙박물관')[0], '지금은 들어갈 수 없어요.');
});

const dayFrom = (from: string, now: Level, ...rest: Level[]): Crowd => {
  const at = Date.parse(`2026-12-24T${from}:00+09:00`);
  return { min: 900, max: 1000, level: now, at, forecast: rest.map((level, i) => ({ min: 900, max: 1000 + (i + 1) * 100, level, at: at + (i + 1) * 3600e3 })) };
};

test('정정 기사는 언제부터 붐비는지, 가장 많을 때, 여유로운 때를 자료 그대로 쓴다', () => {
  const r = report(dayFrom('10:00', '여유', '여유', '보통', '약간 붐빔', '붐빔'), '이태원')!;
  assert.equal(r.kind, 'fix');
  assert.equal(r.turn, '오후 1시부터 약간 붐빕니다');
  assert.equal(r.best, null);
  assert.deepEqual([r.worst, r.peak.max], [Date.parse('2026-12-24T14:00:00+09:00'), 1400]);
});

test('지금 붐비면 다시 여유로워지는 때를 알린다', () => {
  const r = report(dayFrom('20:00', '붐빔', '약간 붐빔', '보통', '보통', '여유'), '이태원')!;
  assert.equal(r.turn, '지금 붐빕니다');
  assert.equal(r.best, Date.parse('2026-12-25T00:00:00+09:00'));
  // 새벽보다 낮의 여유로운 때를 권한다
  const dawn = report(dayFrom('06:00', '붐빔', '여유', '여유', '여유', '여유'), '이태원')!;
  assert.equal(dawn.best, Date.parse('2026-12-24T09:00:00+09:00'));
  assert.equal(report(dayFrom('10:00', '붐빔', '보통'), '이태원')!.best, undefined);
});

test('보통까지만 오르면 붐빈다고 하지 않고, 내내 여유로우면 고칠 것이 없다고 쓴다', () => {
  const note = report(dayFrom('10:00', '여유', '보통', '보통'), '이태원')!;
  assert.deepEqual([note.kind, note.turn], ['note', '오전 11시부터 보통 수준입니다']);
  const keep = report(dayFrom('10:00', '여유', '여유', '여유'), '이태원')!;
  assert.deepEqual([keep.kind, keep.turn], ['keep', '고칠 것이 없습니다']);
  assert.equal(report(dayFrom('10:00', '여유'), '이태원')!.kind, 'keep');
});

test('문이 닫힌 때의 붐빔은 기사로 쓰지 않는다', () => {
  // 목요일 국립중앙박물관은 오후 5시 30분에 닫는다
  assert.equal(report(dayFrom('15:00', '여유', '여유', '붐빔', '붐빔', '붐빔'), '국립중앙박물관')!.kind, 'keep');
  assert.equal(report(dayFrom('20:00', '여유', '붐빔', '붐빔'), '국립중앙박물관'), undefined);
});

test('제목에 쓰는 AI의 말과 조사', () => {
  assert.equal(claimOf('전시 설명이 잘 되어 있고 붐비지 않아 여유롭게 관람 가능', '붐비지 않'), '붐비지 않아');
  assert.equal(claimOf('왕궁의 고즈넉함과 한복 체험', '고즈넉'), '고즈넉함');
  assert.equal(claimOf('도심 속 (한적한) 산책로', '한적'), '한적한');
  assert.deepEqual([josa('서울숲', '은', '는'), josa('경복궁', '은', '는'), josa('DDP', '은', '는'), josa('여의도', '을', '를')], ['서울숲은', '경복궁은', 'DDP는', '여의도를']);
  const said = [{ word: '고즈넉', text: 'ㄱ', week: '2026-12-20' }, { word: '붐비지 않', text: 'ㄴ', week: '2026-12-06' }];
  assert.equal([...said].sort(byClarity)[0].text, 'ㄴ');
  assert.match(tellAi({ asked: '갈 곳?', name: '서울숲', claim: '한산하게', turn: '오후 2시부터 약간 붐빕니다', peak: { min: 1, max: 4000 }, url: 'https://x' }), /서울숲을 두고 “한산하게”.*최대 4,000명/);
});

test('시각별 날씨를 읽고, 모르는 값은 뺀다', () => {
  const d = real();
  const hourly = (at: string, sky: string, falling = '없음') => ({ FCST_DT: at, TEMP: '-4', PRECPT_TYPE: falling, SKY_STTS: sky });
  d.CITYDATA.WEATHER_STTS[0].FCST24HOURS = [hourly('202612240700', '맑음'), hourly('202612240800', '구름많음'), hourly('202612240900', '흐림', '눈'), hourly('202612241000', '흐림', '비/눈'), hourly('202612241100', '?'), {}];
  const r = parseLive(d, NAME, now);
  assert.ok(r.ok);
  assert.deepEqual(r.live.skies.map((s) => s.sky), ['맑음', '구름 많음', '눈', '비나 눈']);
  const air = airOf(r);
  assert.deepEqual(skyAt(air, Date.parse('2026-12-24T08:00:00+09:00'), now), { at: Date.parse('2026-12-24T08:00:00+09:00'), temp: -4, sky: '구름 많음' });
  assert.equal(skyAt(air, null, now)?.sky, '맑음');
  assert.equal(skyAt(air, null, now + 86400e3), undefined);
  assert.equal(skyAt({}, null, now), undefined);
});

test('긴 답은 그 말의 앞뒤만 남긴다', () => {
  assert.deepEqual(clip('설명이 있고 붐비지 않아 여유롭게 관람 가능하며, 시설도 좋음.', '붐비지 않아'), { before: '…', tail: '여유롭게 관람 가능하며…' });
  assert.deepEqual(clip('조용한 산책로.', '조용한'), { before: '', tail: '산책로' });
});

const HOUR = 3600e3;
const at = (text: string) => Date.parse(`2026-12-28T${text}:00+09:00`);
/** 월요일의 자료. levels의 첫 글자는 지금, 나머지는 다음 정시부터의 예측이다. */
const boardAt = (now: string, places: Record<string, string>): Board => {
  const from = Math.floor(at(now) / HOUR) * HOUR + HOUR;
  const crowds = Object.fromEntries(Object.entries(places).map(([name, levels]) => {
    const row = [...levels].map((l, i) => ({ level: LEVELS[Number(l)], min: 100 * i, max: 100 * (i + 1) }));
    return [spotOf(name)!.slug, { ...row[0], at: at(now), forecast: row.slice(1).map((v, i) => ({ ...v, at: from + i * HOUR })) }];
  }));
  return { now: at(now), ...packCrowds(crowds, at(now)), airs: {}, told: {} };
};

test('고를 수 있는 141곳의 이름과 주소가 겹치지 않는다', () => {
  assert.equal(SPOTS.length, 141);
  assert.equal(new Set(SPOTS.map((s) => s.name)).size, 141);
  assert.equal(new Set(SPOTS.map((s) => s.slug)).size, 121);
  for (const s of SPOTS) assert.equal(spotByPath(decodeURIComponent(pathOf(s)).replace('/fix/', '')), s);
  assert.equal(spotByPath('서울숲공원')?.name, '서울숲');
  assert.equal(spotByPath('없는곳'), undefined);
});

test('다른 이름, 첫소리, 치는 도중의 한글로 장소를 찾는다', () => {
  const first = (q: string) => findSpots(q)[0]?.name;
  assert.equal(first('경복궁'), '경복궁');
  assert.equal(first('ㄱㅂㄱ'), '경복궁');
  assert.equal(first('경보'), '경복궁');
  assert.equal(first('남산타워'), 'N서울타워');
  assert.equal(first('강ㄴ'), findSpots('강')[0].name);
  assert.deepEqual(findSpots('부산'), []);
  assert.deepEqual(findSpots('  '), []);
});

test('AI가 구역의 다른 곳을 말한 문장은 이곳의 말로 쓰지 않는다', () => {
  const said = (place: string, name: string, spot?: string) => spotSaid({ place, said: name, spot })?.name;
  assert.equal(said('국립중앙박물관·용산가족공원', '국립중앙박물관'), '국립중앙박물관');
  assert.equal(said('국립중앙박물관·용산가족공원', '용산가족공원'), undefined);
  assert.equal(said('강남 MICE 관광특구', '별마당 도서관', '별마당 도서관'), '별마당 도서관');
  assert.equal(said('남산공원', '남산타워', '남산타워'), 'N서울타워');
  assert.equal(said('이태원 관광특구', '이태원'), '이태원');
});

test('안내판은 여유가 끝나는 시각, 다시 여유로워지는 시각, 문 닫은 때를 말한다', () => {
  const board = boardAt('10:20', { 연남동: '000123000', 이태원: '320000000', 덕수궁: '000000000' });
  const sign = (name: string, t = 0) => signOf(board, spotOf(name)!, t);
  assert.deepEqual([sign('연남동').until, sign('연남동').small], [at('13:00'), '까지 여유']);
  assert.equal(sign('연남동', at('12:30')).small, '30분 남음');
  assert.deepEqual([sign('연남동', at('14:00')).big, sign('연남동', at('14:00')).small], ['약간 붐빔', '오후 4시부터 여유']);
  assert.deepEqual([sign('이태원').big, sign('이태원').small], ['붐빔', '낮 12시부터 여유']);
  // 덕수궁은 월요일에 쉰다.
  assert.deepEqual([sign('덕수궁').big, sign('덕수궁').small], ['문 닫음', '쉬는 날']);
  assert.equal(sign('서울숲').big, '모름');
});

test('시각은 지금부터 예측이 끝날 때까지 30분마다 고르고, 30분은 앞 정시의 값이다', () => {
  const board = boardAt('22:40', { 연남동: '0123' });
  assert.deepEqual(slotsOf(board).map((t) => sayAt(board, t)), ['지금', '밤 11시', '밤 11시 30분', '밤 12시', '밤 12시 30분', '내일 오전 1시'].map((t) => t.replace('밤 11시', '오후 11시')));
  assert.equal(valueAt(board, spotOf('연남동')!, at('23:30'))?.level, '보통');
  assert.equal(valueAt(board, spotOf('연남동')!, at('23:00') + 5 * HOUR), undefined);
});

test('처음 펼칠 기사는 AI의 말을 바로잡을 곳이다', () => {
  const calm: Crowd = { level: '여유', min: 80, max: 100, at: at('10:00'), forecast: [{ at: at('11:00'), level: '여유', min: 80, max: 100 }] };
  const busy: Crowd = { ...calm, forecast: [{ at: at('11:00'), level: '붐빔', min: 800, max: 1000 }] };
  const [a, b] = [spotOf('연남동')!, spotOf('서울숲')!];
  const said = { claim: '조용한' } as Board['told'][string];
  const pack = (x: Crowd, y: Crowd): Board => ({ now: at('10:10'), ...packCrowds({ [a.slug]: x, [b.slug]: y }, at('10:10')), airs: {}, told: { [a.name]: said, [b.name]: said } });
  const trip = [{ name: a.name, at: 0 }];
  assert.equal(leadOf(pack(calm, busy), trip)?.name, b.name);
  assert.equal(leadOf(pack(busy, busy), trip)?.name, a.name);
  assert.equal(leadOf(pack(calm, calm), trip)?.name, a.name);
});

test('나이대는 고른 시각의 사람 수를 지금의 비율로 나눈다', () => {
  const crowd = { level: '여유' as const, min: 80, max: 100, at: at('10:00'), rates: [0, 10, 30, 20, 20, 10, 5, 5], forecast: [{ at: at('11:00'), level: '보통' as const, min: 800, max: 1000 }] };
  const pack = (c: Crowd): Board => ({ now: at('10:10'), ...packCrowds({ [spotOf('연남동')!.slug]: c }, at('10:10')), airs: {}, told: {} });
  const twenties = (t: number) => agesAt(pack(crowd), spotOf('연남동')!, t)?.find((a) => a.label === '20대')?.count;
  assert.deepEqual([twenties(0), twenties(at('11:30'))], [30, 300]);
  assert.equal(agesAt(pack({ ...crowd, rates: undefined }), spotOf('연남동')!, 0), undefined);
});

test('덜 붐비는 순서는 시각을 두고 장소만 바꾼다', () => {
  const board = boardAt('09:10', { 연남동: '0000033', 서울숲: '0330000' });
  const trip = [{ name: '서울숲', at: at('10:00') }, { name: '연남동', at: at('14:00') }];
  const better = calmerOrder(board, trip)!;
  assert.deepEqual(better.trip, [{ name: '서울숲', at: at('14:00') }, { name: '연남동', at: at('10:00') }]);
  assert.deepEqual([better.level, better.from, better.to], ['붐빔', 2, 0]);
  assert.equal(calmerOrder(board, better.trip), undefined);
});

test('같은 시각에 두 곳을 넣으면 맞바꾸고, 지난 시각은 지금으로 옮긴다', () => {
  const trip = [{ name: '서울숲', at: at('10:00') }, { name: '연남동', at: at('14:00') }];
  assert.deepEqual(moveVisit(trip, '연남동', at('10:00')).trip.map((v) => v.at), [at('14:00'), at('10:00')]);
  const board = boardAt('11:10', { 연남동: '0000', 서울숲: '0000' });
  assert.deepEqual(fitTrip(board, trip).map((v) => v.at), [0, at('14:00')]);
  assert.deepEqual(fitTrip(board, [{ name: '서울숲', at: at('08:00') }, { name: '연남동', at: at('09:00') }]).map((v) => v.at), [0, at('12:00')]);
});

test('보낸 순서의 주소를 다시 읽고, 모르는 곳이나 오래된 시각은 읽지 않는다', () => {
  const board = boardAt('11:10', { 연남동: '0000' });
  const query = new URLSearchParams(tripQuery(board, [{ name: '연남동', at: at('14:30') }, { name: '더현대 서울', at: at('12:00') }]));
  assert.deepEqual(readTrip(query.get('p'), query.get('t'), board.now), [{ name: '더현대 서울', at: at('12:00') }, { name: '연남동', at: at('14:30') }]);
  assert.equal(readTrip('부산', String(at('12:00')), board.now), undefined);
  assert.equal(readTrip('연남동', String(at('12:00')), board.now + 90 * HOUR), undefined);
  assert.equal(readTrip(undefined, undefined, board.now), undefined);
});

test('사람 수가 하나도 없어도 화면의 자료를 만든다', () => {
  const board: Board = { now: at('11:10'), ...packCrowds({}, at('11:10')), airs: {}, told: {}, state: 'down' };
  assert.deepEqual(slotsOf(board), [0]);
  assert.deepEqual(firstTrip(board), []);
  assert.deepEqual(findingOf(board), { all: 0, busy: 0 });
  assert.equal(signOf(board, spotOf('경복궁')!, 0).big, '모름');
});

test('나설 때는 여유로울 때 도착하는 마지막 시각을 말한다', () => {
  const say = (now: string, line: string, ride: 30 | 60, name = '연남동') => {
    const legs = legsOf(boardAt(now, { [name]: line }), spotOf(name)!, ride);
    const a = adviceOf(legs);
    return a && [a.kind, a.leg.leave && clock(a.leg.leave), clock(a.leg.arrive)];
  };
  // 9시부터 11시까지 여유, 12시부터 붐빔
  assert.deepEqual(say('08:10', '0000333', 60), ['until', '오전 10:00', '오전 11:00']);
  assert.deepEqual(say('08:10', '0000333', 30), ['until', '오전 10:30', '오전 11:00']);
  assert.deepEqual(say('08:10', '0033333', 60), ['until', 0, '오전 9:10']);
  assert.deepEqual(say('08:10', '3330000', 60), ['from', '오전 10:00', '오전 11:00']);
  assert.deepEqual(say('08:10', '3323333', 60), ['least', '오전 9:00', '오전 10:00']);
  assert.equal(say('08:10', '0000000', 60)?.[0], 'any');
  // 밤에 여유로워지거나, 잠깐만 여유로워도 표와 다른 말을 하지 않는다.
  assert.deepEqual(say('19:45', '2110000', 60), ['from', '오후 9:00', '오후 10:00']);
  assert.deepEqual(say('21:45', '3333300', 60), ['from', '오전 1:00', '오전 2:00']);
  assert.deepEqual(say('08:10', '3300333', 60), ['from', '오전 9:00', '오전 10:00']);
});

test('먼지 예보는 그 시각 것만 쓰고, 빠진 값은 지어내지 않는다', () => {
  const t = at('09:00') / 1000;
  const dusts = readDusts({ hourly: { time: [t, t + 3600, t + 7200], pm10: [30.4, 81, null], pm2_5: [15.6, 76, 3] } });
  assert.deepEqual(dustAt(dusts, at('09:30')), { dust: { label: '좋음', value: 30 }, fine: { label: '보통', value: 16 } });
  assert.deepEqual(dustAt(dusts, at('10:00')), { dust: { label: '나쁨', value: 81 }, fine: { label: '매우 나쁨', value: 76 } });
  assert.equal(dustAt(dusts, at('11:00')), undefined);
  assert.deepEqual(readDusts({ error: true }), []);
});
