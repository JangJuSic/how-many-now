import type { Metadata } from 'next';
import { HomeView } from '../components/HomeView.tsx';
import { SITE_NAME } from '../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = 'AI가 고른 세 곳, 사람들과 엇갈려 가기';
const description = '데이트나 가족 외출에서 갈 세 곳을, 사람이 덜 몰리는 순서로 바꿔 드려요. AI가 추천한 서울의 놀 곳과 서울시의 실시간 인구 예측을 써요.';
export const metadata: Metadata = {
  title: { absolute: `${title} | ${SITE_NAME}` },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/' },
};

export default function Home() {
  return <HomeView who="date" />;
}
