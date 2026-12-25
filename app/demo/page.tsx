import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot } from '../../components/Foot.tsx';

const title = '써 보는 영상';
const description = 'AI의 말을 덮은 사람들이 비켜나는 시각을 찾고, 세 곳을 덜 붐비는 순서로 바꿔 보내는 짧은 영상이에요.';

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
        <p>감기나 미세먼지가 걱정되는 날, 데이트나 가족 외출의 시각과 순서를 정하는 영상이에요. 소리는 없어요.</p>
        <video src="/demo.mp4" poster="/demo.jpg" width={1080} height={1920} controls playsInline preload="metadata" />
        <Link className="button" href="/">앱 열기</Link>
        <h2>영상에 나오는 순서</h2>
        <ol>
          <li>AI가 “여유롭게 시간을 보내기 좋습니다”라고 쓴 더현대 서울이에요. 그곳에 있는 사람들이 그 말을 덮어요. 문장은 GenRank.com이 모은 AI의 답에서 가져왔어요.</li>
          <li>그림을 누르면 한 시간씩 지나가고, 사람 수에 따라 사람들이 다시 서요.</li>
          <li>버튼을 누르면 사람들이 비켜나는 시각까지 가요. 말이 읽히는 때가 여유로운 때예요.</li>
          <li>AI가 조용하다던 곳마다 지금과 가장 붐빌 때의 사람 수를 표에서 견줘요. 곳마다 GenRank.com 원문 링크가 있어요.</li>
          <li>AI는 언제 가면 되는지 거의 말하지 않아요. 그래서 AI가 추천한 세 곳의 순서를 바꿔요. 같은 곳, 같은 시각인데 붐빔이 1곳에서 0곳이 돼요. 회색 칸은 문 닫은 때라 피해 가요.</li>
          <li>칸을 누르면 그곳에 가는 시각을 직접 바꿀 수 있어요.</li>
          <li>세 곳의 지금 미세먼지, 초미세먼지, 날씨와 여는 시간을 봐요.</li>
          <li>상대에게 보내요. 받은 사람이 열면 그때의 새 예측이 나와요.</li>
          <li>계획을 그린 그림도 대화방에 보낼 수 있어요.</li>
          <li>1시간 전 알림을 받아요. 앱을 다시 열면 예측이 달라졌는지 알려줘요.</li>
          <li>내가 받은 AI 답을 붙여 넣어도 덜 붐비는 순서로 바꿔요.</li>
        </ol>
        <p className="more">영상 속 숫자는 2026년 12월 24일 오전에 앱이 받은 실제 값이에요. 장소와 AI 문장 출처: GenRank.com</p>
      </main>
      <Foot />
    </>
  );
}
