import type { Metadata } from 'next';
import { HomeView } from '../components/HomeView.tsx';
import { SITE_NAME } from '../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = `${SITE_NAME} AI가 조용하다던 그곳의 사람 수와 미세먼지`;
const description = 'AI가 조용하다고 쓴 서울의 놀 곳에 지금 몇 명 있는지 보고, 감기, 미세먼지, 날씨가 걱정되는 날의 데이트와 가족 외출을 덜 붐비는 때로 정하세요.';
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/' },
};

export default function Home() {
  return <HomeView />;
}
