/** 아래부터 쌓은 사람들. 줄 수가 같으면 칸마다 크기도 같다. */
export function People({ count, rows }: { count: number; rows: number }) {
  return (
    <svg className="stack" viewBox={`0 0 20 ${rows * 18}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <path key={i} transform={`translate(0 ${(rows - 1 - i) * 18})`} d="M10 1a4.1 4.1 0 1 1 0 8.2A4.1 4.1 0 0 1 10 1zM2.6 17c0-4.6 2.9-6.900 7.400-6.900s7.400 2.300 7.400 6.900z" />
      ))}
    </svg>
  );
}
