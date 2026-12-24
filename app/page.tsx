import type { Metadata } from 'next';
import { HomeView } from '../components/HomeView.tsx';
import { SITE_NAME } from '../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = 'AI가 조용하다던 그곳, 지금 몇 명?';
const description = '데이트나 가족 외출 장소를 AI에게 물었나요? AI가 조용하다던 서울의 그곳에 지금 몇 명 있는지 보고, 여유로운 시각을 골라 보내세요.';
export const metadata: Metadata = {
  title: { absolute: `${title} | ${SITE_NAME}` },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/' },
};

export default function Home() {
  return <HomeView who="date" />;
}
