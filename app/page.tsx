import type { Metadata } from 'next';
import { HomeView } from '../components/HomeView.tsx';
import { SITE_NAME } from '../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = `${SITE_NAME} AI가 조용하다던 그곳, 오늘의 정정 기사`;
const description = 'AI가 조용하다고 쓴 서울의 놀 곳이 오늘 몇 시부터 붐비는지, 서울시 사람 수로 정정 기사를 써 드려요. 감기나 미세먼지가 걱정되는 데이트와 가족 외출 전에 보세요.';
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/' },
};

export default function Home() {
  return <HomeView />;
}
