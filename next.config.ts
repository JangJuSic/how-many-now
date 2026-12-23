import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { '/**': ['./assets/*.woff', './data/history.json'] },
};

export default config;
