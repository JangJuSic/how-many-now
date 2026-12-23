import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { about, parseLive, people, clock } from '../lib/crowd.ts';
import { exactMatch, nearbyFun, partialMatches, placeBySlug, slugOf } from '../lib/search.ts';
import { countPicks, weekLabel } from '../lib/questions.ts';
import { PLACES } from '../lib/places.ts';
import { skyAt } from '../lib/sky.ts';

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

test('낮과 밤이 서울시가 알린 일출 07:44, 일몰 17:19와 맞는다', () => {
  const sky = (t: string) => skyAt(Date.parse(`2026-12-24T${t}:00+09:00`));
  assert.deepEqual(['07:38', '07:50', '12:00', '17:13', '17:25', '23:00'].map(sky), ['night', 'day', 'day', 'day', 'night', 'night']);
  assert.equal(skyAt(Date.parse('2027-06-21T19:30:00+09:00')), 'day');
});
