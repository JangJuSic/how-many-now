import type { Metadata } from 'next';
import { HomeView } from '../../components/HomeView.tsx';
import { WHO } from '../../lib/who.ts';

export const dynamic = 'force-dynamic';

const { title, description, path } = WHO.family;
export const metadata: Metadata = { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path } };

export default function Page() {
  return <HomeView who="family" />;
}
