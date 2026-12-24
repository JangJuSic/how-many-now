import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot } from '../../components/Foot.tsx';

const title = '써 보는 영상';
const description = 'AI가 조용하다던 데이트 장소와 가족 나들이 장소에 지금 몇 명 있는지 확인하고, 여유로운 시각에 보내는 짧은 영상이에요.';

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
        <p>데이트나 가족 외출을 앞두고 AI가 고른 곳을 확인하는 영상이에요. 소리는 없어요.</p>
        <video src="/demo.mp4" poster="/demo.jpg" width={1080} height={1920} controls playsInline preload="metadata" />
        <Link className="button" href="/">앱 열기</Link>
        <h2>영상에 나오는 순서</h2>
        <ol>
          <li>AI가 “조용하고 차분한 산책 데이트에 적합”하다고 쓴 덕수궁길에 시간을 돌려 봐요. 붐비는 시각이 되면 “조용하고”라는 말이 사람에 묻혀요.</li>
          <li>AI가 조용하다던 곳들의 지금과 붐비는 시각을 표 하나로 견줘요.</li>
          <li>“가족 외출”로 바꾸면 가족 나들이에 맞는 질문의 답이 나와요.</li>
          <li>오후 2시가 붐비면 “더 보기”에서 그 시각에 사람이 더 적은 가까운 곳을 찾아요.</li>
          <li>AI의 말이 사람에 묻힌 장면을 그림으로 만들어 대화방에 보낼 수 있어요.</li>
          <li>여유로운 오후 6시로 옮겨서 상대에게 보내요.</li>
          <li>1시간 전 알림을 받으면 나서기 전에 새 예측을 다시 볼 수 있어요.</li>
          <li>내가 받은 AI 답을 붙여 넣으면 그 안의 장소를 한 번에 확인해요.</li>
        </ol>
        <p className="more">영상 속 숫자는 2026년 12월 24일 아침에 앱이 받은 실제 값이에요. AI 추천 출처: GenRank.com</p>
      </main>
      <Foot />
    </>
  );
}
