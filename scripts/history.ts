// 빌드할 때 지난 주들의 AI 답을 받아 data/history.json에 둔다. 지난 주의 답은 바뀌지 않으므로 한 번만 받는다.
// 이번 주 답은 화면을 열 때 lib/said.ts가 받는다.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { ASKED, readWeek, type Week } from '../lib/answers.ts';

const BASE = process.env.GENRANK_API_BASE ?? 'https://www.genrank.com/api/v2';
const CACHE = '.next/cache/genrank';
const headers = { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(path: string) {
  for (let tries = 0; tries < 3; tries++) {
    const res = await fetch(`${BASE}${path}`, { headers, signal: AbortSignal.timeout(20_000) });
    if (res.ok) return res.json();
    if (res.status === 404) return undefined;
    const body = await res.json().catch(() => ({}));
    if (res.status !== 429 || body.code === 'QUOTA_EXCEEDED') throw new Error(`${res.status} ${body.code ?? ''}`);
    await sleep((Number(res.headers.get('retry-after')) || 30) * 1000);
  }
  throw new Error('한도에 걸려 멈춤');
}

const found: Week[] = [];
let fetched = 0;
try {
  if (!process.env.GENRANK_API_KEY) throw new Error('GENRANK_API_KEY가 없음');
  await mkdir(CACHE, { recursive: true });
  const { runs } = await get('/runs?language=ko&weeks=12');
  const weeks: string[] = runs.filter((r: { status: string }) => r.status === 'completed').map((r: { week_start: string }) => r.week_start);
  for (const week of [...new Set(weeks)].sort().reverse()) {
    for (const { slug } of ASKED) {
      const file = `${CACHE}/${slug}_${week}.json`;
      const kept = await readFile(file, 'utf8').then(JSON.parse, () => undefined);
      if (kept) {
        if (kept.answers) found.push(kept);
        continue;
      }
      const started = Date.now();
      const read = readWeek(slug, await get(`/questions/${slug}/results?language=ko&week=${week}`));
      fetched++;
      await writeFile(file, JSON.stringify(read ?? {}));
      if (read) found.push(read);
      // 1분에 30번까지라서 사이를 둔다. 일요일에 한도가 줄면 위에서 기다린다.
      await sleep(Math.max(0, 2200 - (Date.now() - started)));
    }
  }
} catch (e) {
  // 못 받아도 빌드는 이어 간다. 화면은 이번 주 답만으로도 열린다.
  console.warn('지난 답을 다 받지 못했습니다:', e instanceof Error ? e.message : e);
}
await mkdir('data', { recursive: true });
await writeFile('data/history.json', JSON.stringify(found));
console.log(`지난 답 ${found.reduce((n, w) => n + w.answers.length, 0)}개 (새로 받은 질문 ${fetched}개)`);
