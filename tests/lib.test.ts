import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { about, parseLive, people, clock } from '../lib/crowd.ts';
import { exactMatch, nearbyFun, partialMatches, placeBySlug, slugOf } from '../lib/search.ts';
import { countPicks, weekLabel } from '../lib/questions.ts';
import { busyByHour, mentioned, missedByAi } from '../lib/findings.ts';
import type { Level } from '../lib/crowd.ts';
import { PLACES } from '../lib/places.ts';
import { quietQuotes } from '../lib/quotes.ts';
import { ASKED, collect, readWeek } from '../lib/answers.ts';
import { alarmFile } from '../lib/alarm.ts';
import { askedBy } from '../lib/who.ts';
import { calmAt, calmerNear, claimIn, figures, nextCalm, standing, stepsOf, unitFor } from '../lib/stage.ts';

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
  assert.deepEqual(r.live.weather, { temp: 2.5, rain: '비 또는 눈 소식이 없어요.', sunset: '17:19' });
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
  assert.ok(calmAt(r.live, null));
  const calm = nextCalm(r.live, 6);
  assert.ok(calm >= 0 && calmAt(r.live, stepsOf(r.live)[calm]));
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

test('데이트와 가족 외출은 서로 다른 질문을 보고, 모든 질문이 어느 한쪽에는 들어간다', () => {
  for (const q of ASKED) assert.ok(askedBy('date', q.slug) || askedBy('family', q.slug), q.slug);
  assert.ok(askedBy('date', 'travel-attractions-best-general-4') && !askedBy('family', 'travel-attractions-best-general-4'));
  assert.ok(askedBy('family', 'attractions-families-ko') && !askedBy('date', 'attractions-families-ko'));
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
