import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot } from '../../components/Foot.tsx';

const title = '써 보는 영상';
const description = 'AI가 조용하다던 곳을 오늘의 사람 수로 바로잡는 정정 기사를 읽고, 알리고, 보내는 짧은 영상이에요.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/demo' },
  openGraph: {
    title: `지금 가도 될까? ${title}`,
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
        <Link className="brand" href="/">지금 가도 될까?</Link>
        <h1>{title}</h1>
        <p>감기나 미세먼지가 걱정되는 날, 데이트나 가족 외출의 시각을 정하는 영상이에요. 소리는 없어요.</p>
        <video src="/demo.mp4" poster="/demo.jpg" width={1080} height={1920} controls playsInline preload="metadata" />
        <Link className="button" href="/">앱 열기</Link>
        <h2>영상에 나오는 순서</h2>
        <ol>
          <li>AI가 “붐비지 않는” 편이라고 쓴 국립중앙박물관이에요. 서울시 사람 수로 보면 오전 11시부터 약간 붐벼서, 신문의 정정 기사처럼 바로잡아요.</li>
          <li>막대를 누르면 그 시각의 사람 수와 날씨 예보가 나와요.</li>
          <li>AI의 답과 사람 수의 기준을 펼쳐 봐요. 기사마다 GenRank.com 원문 링크가 있어요.</li>
          <li>AI가 조용하다던 다른 곳의 기사도 이어져요. 위에서 서울숲을 누르면 기사와 날씨, 미세먼지가 그곳 것으로 바뀌어요.</li>
          <li>여유로운 때의 1시간 전에 알림을 받아요.</li>
          <li>쓰는 AI에게 오늘의 사람 수를 알려 주고 몇 시에 갈지 다시 물어요.</li>
          <li>내내 여유로운 곳은 고치지 않고 “고칠 것이 없는 말”에 실어요.</li>
          <li>기사를 그림으로도 보낼 수 있어요.</li>
        </ol>
        <p className="more">영상 속 숫자는 2026년 12월 27일 새벽에 앱이 받은 실제 값이에요. 장소와 AI 문장 출처: GenRank.com</p>
      </main>
      <Foot />
    </>
  );
}
