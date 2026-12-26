import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/gothic-a1/400.css';
import '@fontsource/gothic-a1/700.css';
import '@fontsource/gothic-a1/800.css';
import '@fontsource/nanum-myeongjo/400.css';
import '@fontsource/nanum-myeongjo/800.css';
import './globals.css';
import { SITE_NAME, siteUrl } from '../lib/site.ts';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE_NAME} 서울 놀 곳 사람 수와 미세먼지`, template: `%s | ${SITE_NAME}` },
  description: '서울에서 놀러 갈 곳을 검색하면 지금 사람이 대략 몇 명 있는지, 초미세먼지는 어떤지 알려드려요.',
  openGraph: { siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#f1f2f1' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div className="page">{children}</div>
      </body>
    </html>
  );
}
