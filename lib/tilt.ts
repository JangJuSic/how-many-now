const rad = Math.PI / 180;

/** 화면이 오른쪽으로 몇 도 기울었는지. 왼쪽이면 음수. 휴대폰을 눕혀 들든 세워 들든 중력 쪽으로 잰다. */
export function rollOf(beta: number, gamma: number, screen = 0) {
  const x = -Math.cos(beta * rad) * Math.sin(gamma * rad);
  const y = Math.sin(beta * rad);
  const up = x * Math.cos(screen * rad) - y * Math.sin(screen * rad);
  return Math.asin(Math.max(-1, Math.min(1, -up))) / rad;
}

/** 이보다 작으면 바로 든 것으로 본다. */
export const LEVEL = 9;
/** 이만큼 기울이면 시간이 가기 시작한다. */
const MOVE = 16;

/** 그 기울기에서 한 시간이 지나는 데 걸리는 시간(ms). 많이 기울일수록 빠르다. */
export const paceOf = (roll: number) => (Math.abs(roll) < MOVE ? undefined : Math.abs(roll) < 30 ? 520 : 280);
