import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot } from '../../components/Foot.tsx';

const title = '써 보는 영상';
const description = '서울 지도에서 지금 사람 수를 보고, 시간을 밀고, AI가 추천한 곳을 고르는 44초 영상이에요.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/demo' },
  openGraph: {
    title: `지금 몇 명, ${title}`,
    description,
    url: '/demo',
    images: [{ url: '/demo.jpg', width: 1080, height: 1920 }],
    videos: [{ url: '/demo.mp4', width: 1080, height: 1920, type: 'video/mp4' }],
  },
};

export default function DemoPage() {
  return (
    <>
      <main className="wrap demo">
        <Link className="brand" href="/">지금 몇 명</Link>
        <h1>{title}</h1>
        <p>앱을 직접 써 보는 44초 영상이에요. 소리는 없어요.</p>
        <video src="/demo.mp4" poster="/demo.jpg" width={1080} height={1920} controls playsInline preload="metadata" />
        <Link className="button" href="/">앱 열기</Link>
        <p className="more">영상 속 숫자는 2026년 12월 24일 아침에 앱이 받은 실제 값이에요. AI 추천 출처: GenRank.com</p>
      </main>
      <Foot />
    </>
  );
}
