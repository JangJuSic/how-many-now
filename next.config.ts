import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // 꾸밈을 첫 HTML에 함께 보낸다. 느린 휴대폰에서도 꾸밈을 기다리지 않는다.
  experimental: { inlineCss: true },
  // 데이트와 가족 외출을 한 화면으로 합쳤다. 이미 보낸 주소도 열리게 한다.
  redirects: async () => ['/date', '/family'].map((source) => ({ source, destination: '/', permanent: true })),
  headers: async () => [{ source: '/fonts/:file*.woff2', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }],
  outputFileTracingIncludes: { '/**': ['./assets/*.woff', './data/history.json'] },
};

export default config;
