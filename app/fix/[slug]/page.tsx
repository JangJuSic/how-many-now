import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HomeView } from '../../../components/HomeView.tsx';
import { placeBySlug, shortName } from '../../../lib/search.ts';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props['params']) => {
  try {
    return placeBySlug(decodeURIComponent((await params).slug));
  } catch {
    return undefined;
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const place = await find(params);
  if (!place) return {};
  const title = `${shortName(place)}, AI의 말을 바로잡습니다`;
  const description = `AI가 조용하거나 여유롭다고 쓴 ${shortName(place)}, 오늘 몇 시부터 붐비는지 서울시 자료로 쓴 정정 기사예요.`;
  const { slug } = await params;
  const url = `/fix/${slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function FixPage({ params }: Props) {
  const place = await find(params);
  if (!place) notFound();
  return <HomeView slug={decodeURIComponent((await params).slug)} name={shortName(place)} />;
}
