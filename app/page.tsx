import type { Metadata } from 'next';
import { HomeView } from '../components/HomeView.tsx';
import { readTrip } from '../lib/board.ts';
import { SITE_NAME } from '../lib/site.ts';

export const dynamic = 'force-dynamic';

const title = `${SITE_NAME} AI가 조용하다던 곳, 몇 시까지 조용할까요?`;
const description = 'AI가 조용하다고 쓴 서울의 놀 곳이 오늘 몇 시까지 여유로운지 서울시 사람 수로 보여드려요. 141곳의 붐비는 시각, 날씨, 미세먼지를 보고 세 곳을 도는 순서를 정하세요. 감기나 미세먼지가 걱정되는 데이트와 가족 외출 전에 보세요.';
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/' },
};

type Props = { searchParams: Promise<{ p?: string | string[]; t?: string | string[] }> };

export default async function Home({ searchParams }: Props) {
  const { p, t } = await searchParams;
  return <HomeView trip={readTrip(p, t, Date.now())} />;
}
