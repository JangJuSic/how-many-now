/** 누구와 나가는지에 따라 AI에게 물은 질문이 다르다. 고른 쪽의 질문에 나온 문장만 보여준다. */
export type Who = 'date' | 'family';

/** 데이트와 가족 외출 어느 쪽이든 물을 만한 질문 */
const BOTH = ['places-best-general', 'travel-attractions-best-general', 'landmarks-must-see-travelers-ko'];

export const WHO = {
  date: {
    path: '/date', tab: '데이트', start: 14,
    lead: '데이트하다 사람에 치이지 않는 순서를 찾아요.',
    title: '데이트 코스, 사람들과 엇갈리기',
    description: 'AI가 추천한 서울 데이트 장소 세 곳을 언제 붐비는지 견줘서, 사람이 덜 몰리는 순서로 바꿔 상대에게 보내세요.',
    first: ['travel-attractions-best-general-4'],
    slugs: ['travel-attractions-best-general-4', 'travel-attractions-best-general-3', 'places-best-general-2', 'cultural-best-general-9', 'shopping-districts-popular-visitors-ko', ...BOTH],
  },
  family: {
    path: '/family', tab: '가족 외출', start: 11,
    lead: '아이나 부모님이 고생하지 않는 순서를 찾아요.',
    title: '가족 나들이, 사람들과 엇갈리기',
    description: 'AI가 추천한 서울 가족 나들이 장소 세 곳을 언제 붐비는지 견줘서, 사람이 덜 몰리는 순서로 바꿔 가족에게 보내세요.',
    first: ['attractions-families-ko', 'travel-attractions-best-general-2'],
    slugs: ['attractions-families-ko', 'travel-attractions-best-general-2', 'cultural-best-general-8', 'travel-unesco-best-general', ...BOTH],
  },
} as const satisfies Record<Who, { path: string; tab: string; /** 처음 보여줄 때 집을 나서는 시각 */ start: number; lead: string; title: string; description: string; first: readonly string[]; slugs: readonly string[] }>;

export const askedBy = (who: Who, slug: string) => (WHO[who].slugs as readonly string[]).includes(slug);
/** 고른 외출에 꼭 맞는 질문일수록 앞 번호 */
export const askedFirst = (who: Who, slug: string) => {
  const i = (WHO[who].first as readonly string[]).indexOf(slug);
  return i < 0 ? WHO[who].first.length : i;
};
