import { weekLabel } from '../lib/questions.ts';

export function Foot({ week }: { week?: string }) {
  return (
    <footer className="wrap foot">
      <p>
        이 화면은 서울특별시 공공데이터를 이용해요. 사람 수와 초미세먼지 출처:{' '}
        <a href="https://data.seoul.go.kr/SeoulRtd/">서울시 실시간 도시데이터</a>. 사람 수는 휴대전화 신호로
        추정한 값이고, 재고 나서 보통 30분쯤 뒤에 올라와요.
      </p>
      {week && (
        <p>
          AI 추천 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> ({weekLabel(week)} 측정)
        </p>
      )}
    </footer>
  );
}
