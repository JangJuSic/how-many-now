import type { Level } from '../lib/crowd.ts';

const COUNT: Record<Level, number> = { 여유: 10, 보통: 30, '약간 붐빔': 54, 붐빔: 86 };
const COLS = 18;
const ROWS = 5;

const mix = (i: number) => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};
const SPOTS = Array.from({ length: COLS * ROWS }, (_, i) => i).sort((a, b) => mix(a) - mix(b));

/** 붐비는 단계를 사람 모양의 많고 적음으로 보여준다. 실제 인원수를 하나씩 그린 것은 아니다. */
export function People({ level }: { level: Level }) {
  return (
    <svg className="people" viewBox="0 0 380 140" role="img" aria-label={`붐비는 정도: ${level}`}>
      {SPOTS.slice(0, COUNT[level]).map((at) => {
        const x = Math.round((at % COLS) * 20.6 + mix(at + 200) * 5);
        const y = Math.round(Math.floor(at / COLS) * 27 + mix(at + 400) * 6);
        return (
          <g key={at} transform={`translate(${x} ${y})`} fill="#17130a">
            <circle cx="7" cy="4.5" r="4" />
            <path d="M0 22v-6a7 7 0 0 1 14 0v6z" />
          </g>
        );
      })}
    </svg>
  );
}
