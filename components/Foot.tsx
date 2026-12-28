import { weekLabel } from '../lib/questions.ts';

export function Foot({ week, map }: { week?: string; map?: boolean }) {
  return (
    <footer className="wrap foot">
      <p>
        장소와 AI의 말 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>{week && ` (${weekLabel(week)} 측정)`}
      </p>
      <p>
        이 화면은 서울특별시 공공데이터를 이용해요. 사람 수, 먼지, 날씨 출처:{' '}
        <a href="https://data.seoul.go.kr/SeoulRtd/">서울시 실시간 도시데이터</a>. 사람 수는 휴대전화 신호로
        추정한 값이고, 재고 나서 보통 30분쯤 뒤에 올라와요.
      </p>
      <p>시각별 먼지 예보: <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0), 유럽 코페르니쿠스 대기 감시 서비스(CAMS)</p>
      {map && <p>지도: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자</p>}
    </footer>
  );
}
