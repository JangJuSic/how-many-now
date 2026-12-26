import { ASKED, questionUrl } from '../lib/answers.ts';

/** 숫자나 문장이 나온 GenRank 질문들. 질문마다 그 답이 모인 쪽으로 간다. */
export function Sources({ slugs }: { slugs: string[] }) {
  return (
    <>
      출처: GenRank.com{' '}
      {ASKED.filter((q) => slugs.includes(q.slug)).map((q, i) => (
        <span key={q.slug}>{i > 0 && ', '}<a className="src wk" href={questionUrl(q.slug)}>{q.short}</a></span>
      ))}
    </>
  );
}
