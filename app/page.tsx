import type { Metadata } from 'next';
import { HomeView } from '../components/HomeView.tsx';
import { SITE_NAME } from '../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = 'AI가 조용하다던 그곳, 지금 몇 명?';
const description = 'AI가 조용하다고 쓴 서울의 놀 곳에 지금 몇 명 있는지 보고, 데이트나 가족 외출에서 갈 세 곳을 덜 붐비는 순서로 바꿔 보세요.';
export const metadata: Metadata = {
  title: { absolute: `${title} | ${SITE_NAME}` },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/' },
};

export default function Home() {
  return <HomeView />;
}
