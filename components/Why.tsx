import type { Theme } from './Explorer.tsx';

export type Reason = Pick<Theme, 'key' | 'chip' | 'url' | 'total'> & { ais: number };

export const mapUrl = (name: string) => `https://map.naver.com/p/search/${encodeURIComponent(name)}`;

/** 추천한 AI 수와 그 답이 있는 GenRank 질문, 그리고 가는 길 */
export function Why({ name, reasons }: { name: string; reasons: Reason[] }) {
  return (
    <p className="why">
      {reasons.map((r) => (
        <a key={r.key} href={r.url}>{r.chip}: AI {r.total}개 중 {r.ais}개가 추천</a>
      ))}
      <a className="go" href={mapUrl(name)} target="_blank" rel="noreferrer">가는 길</a>
    </p>
  );
}
