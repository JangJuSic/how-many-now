// 시험용 서버. 앱에는 들어가지 않는다. 광화문·덕수궁은 2026-12-24에 받은 실제 응답을
// 시각만 지금으로 옮겨 돌려주고, 나머지 곳은 화면 시험을 위해 지어낸 값이다.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const real = readFileSync(new URL('./fixtures/gwanghwamun.json', import.meta.url), 'utf8');
const BASE = Date.parse('2026-12-24T06:33:00+09:00');
const LEVELS = [['여유', 3000], ['보통', 8000], ['약간 붐빔', 24000], ['붐빔', 52000]];

const kst = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const shift = (text) =>
  text.replace(/2026-12-2\d \d\d:\d\d/g, (t) => kst(Date.parse(t.replace(' ', 'T') + ':00+09:00') + Date.now() - BASE));

createServer((req, res) => {
  const url = decodeURIComponent(req.url);
  const send = (body, status = 200) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(typeof body === 'string' ? body : JSON.stringify(body));
  };
  const q = url.match(/^\/questions\/([^/]+)\/results/);
  if (q) {
    if (!req.headers.authorization) return send({ error: '', code: 'UNAUTHORIZED' }, 401);
    const lists = [['경복궁', 'N서울타워', '불국사', '서울숲'], ['경복궁', '성수동', '서울식물원'], ['N서울타워', '경복궁', '에버랜드', '별마당 도서관']];
    return send({ week_start: '2026-12-20', responses: lists.map((names, i) => ({ model_id: `ai-${i}`, status: 'ok', entities: names.map((name, j) => ({ name, rank: j + 1 })) })) });
  }
  const name = url.split('/').at(-1);
  const light = url.includes('/citydata_ppltn/');
  if (name === '광화문·덕수궁' && !light) return send(shift(real));
  if (name === '서촌' && !light) return send({ 'RESULT.CODE': 'ERROR-500' });
  if (name === '노들섬' && !light) return setTimeout(() => send(real), 9000);
  const body = JSON.parse(shift(real));
  body.CITYDATA.AREA_NM = name === '인사동' ? '광화문·덕수궁' : name;
  const p = body.CITYDATA.LIVE_PPLTN_STTS[0];
  const [level, min] = LEVELS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 4];
  Object.assign(p, { AREA_CONGEST_LVL: level, AREA_PPLTN_MIN: String(min), AREA_PPLTN_MAX: String(min + 2000) });
  p.FCST_PPLTN.forEach((f, i) => {
    const n = Math.round((min * (1 + Math.sin((i + min) / 3) * 0.7)) / 500) * 500;
    Object.assign(f, { FCST_PPLTN_MIN: String(n), FCST_PPLTN_MAX: String(n + 1000), FCST_CONGEST_LVL: LEVELS.findLast(([, m]) => n >= m * 0.6)?.[0] ?? '여유' });
  });
  if (name === '익선동') p.PPLTN_TIME = kst(Date.now() - 4 * 3600e3);
  if (name === '북촌한옥마을') body.CITYDATA.WEATHER_STTS[0].PM25 = '점검중';
  if (light) return send({ 'SeoulRtd.citydata_ppltn': [{ AREA_NM: body.CITYDATA.AREA_NM, ...p }] });
  send(body);
}).listen(4010, () => console.log('mock 4010'));
