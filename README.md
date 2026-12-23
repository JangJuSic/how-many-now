# 지금 몇 명

서울에서 놀러 갈 곳을 검색하면 지금 사람이 대략 몇 명 있는지, 초미세먼지는 어떤지 알려주는 웹앱입니다.
AI가 추천한 곳을 지금 덜 붐비는 순서로도 볼 수 있습니다.

배포 주소: <https://how-many-now.vercel.app>

- 사람 수는 서울시가 휴대전화 신호로 추정한 값이며, 화면에 잰 시각을 함께 보여줍니다. 보통 30분쯤 늦게 올라옵니다.
- 잰 지 90분이 넘은 값, 다른 곳의 값, 빈 값은 보여주지 않고 "지금은 몇 명인지 몰라요"라고 알립니다.
- 서울 121곳 밖은 자료가 없다고 알립니다. 숫자를 지어내지 않습니다.

## 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # 키 두 개를 채웁니다
npm run dev                  # http://localhost:3000
```

| 환경 변수 | 뜻 |
|---|---|
| `SEOUL_API_KEY` | [서울 열린데이터광장](https://data.seoul.go.kr) 일반 인증키 |
| `GENRANK_API_KEY` | [GenRank API 키](https://www.genrank.com/api-key) |
| `SITE_URL` | 배포한 주소. 공유 그림과 사이트맵에 씁니다 |

키는 서버에서만 읽습니다. 저장소와 화면에는 나오지 않습니다.

## 쓰는 자료

| 자료 | 주소 | 새로 받는 때 |
|---|---|---|
| GenRank API v2 | `GET /questions/{slug}/results?language=ko` | 6시간마다 확인 (지수는 매주 바뀜) |
| 서울시 실시간 도시데이터 | `/{KEY}/json/citydata/1/5/{장소}` | 누군가 볼 때, 5분에 한 번까지 |

GenRank 답변에서는 장소마다 몇 개의 AI가 추천했는지만 셉니다. 순서는 서울시의 붐비는 단계로 정하며, GenRank의 순위가 아닙니다.
장소 이름이 정확히 맞을 때만 서울시 구역과 잇습니다. 구역의 일부인 곳(예: N서울타워)은 구역 전체의 값이라고 표시합니다.
121곳의 이름과 위치는 <https://data.seoul.go.kr/SeoulRtd/list>에서 가져왔습니다.

질문 목록은 `lib/questions.ts`에 있습니다.

## 시험

```bash
npm test          # 자료 해석과 검색
npm run mock      # 키 없이 화면을 볼 때 쓰는 가짜 서버 (4010번)
SEOUL_API_KEY=x GENRANK_API_KEY=x SEOUL_API_BASE=http://127.0.0.1:4010 GENRANK_API_BASE=http://127.0.0.1:4010 npm run dev
```

가짜 서버의 숫자는 화면 시험용이며 앱에는 들어가지 않습니다.

## 출처와 도구

- AI 추천 출처: [GenRank.com](https://www.genrank.com)
- 사람 수와 먼지 출처: 서울특별시 공공데이터 (실시간 도시데이터). [이용약관](https://data.seoul.go.kr/etc/accessTerms.do)에 따라 모든 자료 화면 아래에 표시합니다
- 글꼴: Gothic A1 (SIL Open Font License)
- 만든 도구: Next.js, React. 코드는 Claude의 도움을 받아 작성했습니다.
