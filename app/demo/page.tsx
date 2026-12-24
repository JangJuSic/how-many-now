import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot } from '../../components/Foot.tsx';

const title = '써 보는 영상';
const description = 'AI가 고른 데이트 장소와 가족 나들이 장소 세 곳을, 사람이 덜 몰리는 순서로 바꿔 보내는 짧은 영상이에요.';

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
          <li>AI가 데이트하기 좋다고 답한 덕수궁길, 경복궁, 광화문광장을 답에 나온 순서대로 오후 2시, 4시, 6시에 가면 두 곳이 붐벼요.</li>
          <li>“덜 붐비는 순서로 바꾸기”를 누르면 길이 움직여요. 같은 곳, 같은 시각인데 붐빔이 0곳이 돼요.</li>
          <li>번호를 끌면 시각도 직접 바꿀 수 있어요.</li>
          <li>그림 아래에서 시각마다 몇 명일지, 앞 장소에서 얼마나 떨어져 있는지 봐요.</li>
          <li>상대에게 보내요. 받은 사람이 열면 그때의 새 예측이 나와요.</li>
          <li>계획을 그린 그림도 대화방에 보낼 수 있어요.</li>
          <li>“가족 외출”로 바꾸면 다른 답이 나와요. 이날은 붐빔이 3곳에서 2곳으로 줄었어요.</li>
          <li>1시간 전 알림을 받아요. 앱을 다시 열면 예측이 달라졌는지 알려줘요.</li>
          <li>내가 받은 AI 답을 붙여 넣어도 덜 붐비는 순서로 바꿔요.</li>
          <li>AI가 조용하다던 곳의 “조용하고”라는 말이 몇 시에 사람에 묻히는지도 봐요.</li>
        </ol>
        <p className="more">영상 속 숫자는 2026년 12월 24일 아침에 앱이 받은 실제 값이에요. AI 추천 출처: GenRank.com</p>
      </main>
      <Foot />
    </>
  );
}
