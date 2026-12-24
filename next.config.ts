import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // 꾸밈 규칙을 첫 HTML에 함께 보내, 느린 연결에서도 글과 모양이 한 번에 나온다.
  experimental: { inlineCss: true },
  // 데이트와 가족 외출을 한 화면으로 합쳤다. 이미 보낸 주소도 열리게 한다.
  redirects: async () => ['/date', '/family'].map((source) => ({ source, destination: '/', permanent: true })),
  outputFileTracingIncludes: { '/**': ['./assets/*.woff', './data/history.json'] },
};

export default config;
