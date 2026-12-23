# 지금 몇 명

서울에서 놀러 갈 곳을 검색하면 지금 사람이 대략 몇 명 있는지, 초미세먼지는 어떤지 알려주는 웹앱입니다.
친구나 연인과 만날 곳을 정하고 집을 나서기 전에 여는 화면입니다. AI가 추천한 곳을 지금 덜 붐비는 순서로 보여줍니다.

## AI 답에는 없는 사실

GenRank의 AI 추천과 서울시 사람 수를 맞춰 보면, AI 답만 읽어서는 알 수 없는 것이 나옵니다. 화면을 열 때마다 그때의 값으로 다시 셉니다.

2026년 12월 24일 오전 7시 20분 값으로 본 예입니다.

- AI가 추천한 27곳 중 지금 붐비는 곳은 없지만, 오후 4시에는 26곳이 붐빈다고 예측됩니다.
- 같은 시각 AI가 추천하지 않은 43곳은 28곳만 붐빕니다.
- 오후 4시에 두 번째로 사람이 많을 명동 관광특구는 AI들의 답에 한 번도 나오지 않습니다.

세는 방법은 `lib/findings.ts`에 있습니다. "약간 붐빔"부터 붐비는 곳으로 셉니다.

## 할 수 있는 일

- 서울 지도에서 놀 곳 70곳의 사람 수를 점으로 보고, 시간을 밀어 앞으로 12시간의 예측을 봅니다.
- 장소마다 시간대별 사람 수, 나이대, 날씨, 근처 행사를 보여줍니다.
- 만날 시각을 고르면 "오후 2시에 서울숲에서 볼까?"를 그때의 예측과 함께 친구에게 보내고, 가는 길을 바로 엽니다.
- 추천마다 그 답이 나온 GenRank 질문 페이지로 가는 링크를 답니다.
- 자주 가는 곳을 저장합니다. 저장한 목록은 쓰는 사람의 브라우저에만 남습니다.

배포 주소: <https://how-many-now.vercel.app>

시연 영상: <https://how-many-now.vercel.app/demo>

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
| 서울시 실시간 도시데이터 (장소 화면) | `/{KEY}/json/citydata/1/5/{장소}` | 누군가 볼 때, 장소마다 5분에 한 번까지 |
| 서울시 실시간 인구데이터 (지도) | `/{KEY}/json/citydata_ppltn/1/5/{장소}` | 누군가 볼 때, 70곳을 10분에 한 번까지 |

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
- 서울 경계와 한강: © OpenStreetMap contributors (ODbL)
- 글꼴: Gothic A1 (SIL Open Font License)
- 만든 도구: Next.js, React. 코드는 Claude의 도움을 받아 작성했습니다.
