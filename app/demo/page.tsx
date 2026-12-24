import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot } from '../../components/Foot.tsx';

const title = '써 보는 영상';
const description = 'AI가 추천한 서울 나들이 세 곳을, 사람이 덜 몰리는 순서로 바꿔 보내는 짧은 영상이에요.';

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
        <p>데이트나 가족 외출을 앞두고 갈 순서를 정하는 영상이에요. 소리는 없어요.</p>
        <video src="/demo.mp4" poster="/demo.jpg" width={1080} height={1920} controls playsInline preload="metadata" />
        <Link className="button" href="/">앱 열기</Link>
        <h2>영상에 나오는 순서</h2>
        <ol>
          <li>AI가 추천한 국립중앙박물관, DDP, 코엑스 아쿠아리움을 답에 나온 순서대로 오후 2시, 4시, 6시에 가면 한 곳이 붐벼요. 장소는 GenRank.com이 모은 AI의 답에서 가져왔어요.</li>
          <li>“덜 붐비는 순서로 바꾸기”를 누르면 길이 움직여요. 같은 곳, 같은 시각인데 붐빔이 0곳이 돼요. 회색 칸은 문 닫은 때라 피해 가요.</li>
          <li>번호를 끌면 시각도 직접 바꿀 수 있어요.</li>
          <li>세 곳의 지금 미세먼지, 초미세먼지, 날씨를 표 하나로 봐요.</li>
          <li>시각마다 몇 명일지, 몇 시까지 여는지 순서대로 봐요.</li>
          <li>상대에게 보내요. 받은 사람이 열면 그때의 새 예측이 나와요.</li>
          <li>계획을 그린 그림도 대화방에 보낼 수 있어요.</li>
          <li>1시간 전 알림을 받아요. 앱을 다시 열면 예측이 달라졌는지 알려줘요.</li>
          <li>내가 받은 AI 답을 붙여 넣어도 덜 붐비는 순서로 바꿔요.</li>
          <li>AI가 조용하다던 곳의 “여유롭게”라는 말이 몇 시에 사람에 묻히는지도 봐요.</li>
        </ol>
        <p className="more">영상 속 숫자는 2026년 12월 24일 오전에 앱이 받은 실제 값이에요. 장소와 AI 문장 출처: GenRank.com</p>
      </main>
      <Foot />
    </>
  );
}
