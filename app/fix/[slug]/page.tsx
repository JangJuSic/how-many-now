import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HomeView } from '../../../components/HomeView.tsx';
import { josa } from '../../../lib/paper.ts';
import { spotByPath } from '../../../lib/spots.ts';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props['params']) => {
  try {
    return spotByPath(decodeURIComponent((await params).slug));
  } catch {
    return undefined;
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const spot = await find(params);
  if (!spot) return {};
  const title = `${spot.name}, AI의 말을 바로잡습니다`;
  const description = `${josa(spot.name, '이', '가')} 오늘 몇 시부터 붐비는지, AI가 쓴 말과 견주어 서울시 자료로 쓴 기사예요.`;
  const { slug } = await params;
  const url = `/fix/${slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function FixPage({ params }: Props) {
  const spot = await find(params);
  if (!spot) notFound();
  return <HomeView path={decodeURIComponent((await params).slug)} />;
}
