import type { Level } from './crowd.ts';

/** 같은 소리를 늘 똑같이 만들기 위한 난수 */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** 모음마다 입안에서 울리는 높이(Hz). 아, 이, 우, 에, 오, 어 */
const VOWELS = [[800, 1250, 2700], [300, 2250, 3000], [340, 850, 2400], [500, 1850, 2600], [450, 850, 2600], [600, 1050, 2600]];
const RINGS = [1, 0.8, 0.45];

/**
 * 사람들의 웅성거림. 여러 사람이 저마다 다른 높이와 빠르기로 뜻 없는 말을 하는 소리를 겹친다.
 * 현장에서 잰 소리가 아니다. 끝과 처음이 이어져 되풀이해도 끊기지 않는다. 크기(실효값)는 늘 0.1이다.
 */
export function murmur(rate: number, seconds: number, people: number): Float32Array<ArrayBuffer> {
  const n = Math.floor(rate * seconds);
  const out = new Float32Array(n);
  for (let who = 0; who < people; who++) {
    const roll = dice(who * 7919 + 17);
    const high = who % 2 ? 175 + roll() * 60 : 95 + roll() * 45;
    const body = who % 2 ? 1.15 : 1;
    const near = 0.35 + 0.65 * roll() ** 2;
    const pace = 0.15 + roll() * 0.08;
    let from = roll() * seconds;
    const end = from + seconds - 0.3;
    while (from < end) {
      // 몇 마디를 잇고 잠깐 쉰다.
      const words = 4 + Math.floor(roll() * 9);
      for (let i = 0; i < words && from < end; i++) {
        const long = Math.floor(rate * pace * (0.75 + roll() * 0.7));
        const start = Math.floor(from * rate);
        const vowel = VOWELS[Math.floor(roll() * VOWELS.length)];
        const pitch = high * (1.12 - 0.2 * (i / words) + (roll() - 0.5) * 0.12);
        const loud = near * (0.6 + roll() * 0.4);
        const rings = vowel.map((f, k) => {
          const r = Math.exp((-Math.PI * (70 + 45 * k)) / rate);
          return { a: 2 * r * Math.cos((2 * Math.PI * f * body) / rate), b: -r * r, g: (1 - r) * RINGS[k], y1: 0, y2: 0 };
        });
        let phase = 0;
        for (let t = 0; t < long; t++) {
          const u = t / long;
          phase += (pitch * (1 + 0.05 * Math.sin(u * 5))) / rate;
          phase -= Math.floor(phase);
          // 목청의 떨림에 숨소리를 조금 섞는다. 음절의 첫머리는 숨소리가 더 크다.
          const breath = (roll() - 0.5) * (u < 0.18 ? 0.9 : 0.12);
          const source = (u < 0.12 ? 0.2 : 1) * (1 - 2 * phase) + breath;
          let v = 0;
          for (const k of rings) {
            const y = source * k.g + k.a * k.y1 + k.b * k.y2;
            k.y2 = k.y1;
            k.y1 = y;
            v += y;
          }
          out[(start + t) % n] += v * loud * Math.sin(Math.PI * u) ** 0.7;
        }
        from += long / rate;
      }
      from += 0.15 + roll() * 0.6;
    }
  }
  // 넓은 곳에서 되울리는 소리를 얹는다.
  const wet = new Float32Array(n);
  for (const [ms, g] of [[0, 1], [23, 0.5], [41, 0.42], [67, 0.34], [97, 0.27], [139, 0.2], [191, 0.14]]) {
    const late = Math.round((ms / 1000) * rate);
    for (let i = 0; i < n; i++) wet[i] += g * out[(i - late + n) % n];
  }
  let power = 0;
  for (const v of wet) power += v * v;
  const scale = 0.1 / Math.sqrt(power / n || 1);
  for (let i = 0; i < n; i++) wet[i] *= scale;
  return wet;
}

/** 단계마다 웅성거림의 크기(실효값). 그림이 글자를 가리는 규칙과 같이, 말이 묻히는지는 서울시의 단계가 정한다. */
const LOUD: Record<Level, [number, number]> = { 여유: [0.004, 0.01], 보통: [0.035, 0.055], '약간 붐빔': [0.13, 0.18], 붐빔: [0.2, 0.25] };

/** 그 시각의 웅성거림 크기. 같은 단계 안에서는 사람이 많을수록(그날 가장 많을 때 1) 커진다. */
export const loudness = (level: Level, share: number) => LOUD[level][0] + (LOUD[level][1] - LOUD[level][0]) * Math.max(0, Math.min(1, share));

/** AI의 말이 들리는지 */
export const HEARD: Record<Level, string> = { 여유: '말이 잘 들려요', 보통: '말이 조금 묻혀요', '약간 붐빔': '말이 거의 묻혔어요', 붐빔: '말이 안 들려요' };
