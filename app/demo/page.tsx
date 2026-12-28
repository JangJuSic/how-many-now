import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot } from '../../components/Foot.tsx';

const title = '써 보는 영상';
const description = 'AI가 조용하다던 곳이 몇 시까지 여유로운지 보고, 세 곳을 도는 순서를 정하는 짧은 영상이에요.';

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
          <li>AI가 “조용히 시간 보내기 알맞아요”라고 쓴 별마당 도서관이에요. 시각을 누르면 그때의 사람들이 와서, 오후 2시에는 말이 안 보여요.</li>
          <li>같은 곳에서 일행을 찾아봐요. 가장 붐비는 오후 2시와 한산한 오전 11시의 사람들 속에서 몇 초씩 걸리는지 견줘요.</li>
          <li>AI가 조용하다던 18곳의 지금과 오후 2시를 표로 견줘요. 장소를 누르면 그림이 그곳으로 바뀌어요.</li>
          <li>표에 없는 곳은 검색해요. 홍대를 치면 지금 ‘여유’이고, 오후 4시에는 ‘약간 붐빔’이 돼요.</li>
          <li>안내판에서 장소마다 몇 시까지 여유로운지 봐요. AI의 말 옆에는 GenRank.com 원문 링크가 있어요.</li>
          <li>서울 141곳에서 장소를 찾고, 담은 곳에 갈 시각을 30분마다 골라요. 경복궁을 오전 11시로 바꾸면 ‘보통’이 돼요.</li>
          <li>오후 3시 경복궁에 어느 나이대가 몇 명쯤 있을지 숫자로 봐요. 지금의 나이 비율로 어림한 수예요.</li>
          <li>세 곳을 도는 순서를 그림으로 봐요. 칸을 누르면 시각이, 이름을 누르면 장소가 바뀌어요.</li>
          <li>순서를 보내면 받은 사람은 그때의 새 예측으로 열어요.</li>
        </ol>
        <p className="more">영상에서 일행을 찾는 데 걸린 시간은 보기로 정한 값이고, 앱에서는 직접 찾은 시간이 나와요. 사람 수와 날씨는 2026년 12월 27일 오전 4시 40분의 서울시 예측이고, 나이 비율은 5시 반 무렵의 값이에요. 장소와 AI 문장 출처: GenRank.com</p>
      </main>
      <Foot />
    </>
  );
}
