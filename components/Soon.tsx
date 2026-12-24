import { Suspense, type ReactNode } from 'react';
import { Waiting } from './Waiting.tsx';

const Late = async ({ view }: { view: Promise<ReactNode> }) => await view;

/** 자료가 금방 오면 첫 HTML에 바로 담는다. 늦으면 기다린다는 말을 먼저 보여주고 뒤에 채운다. */
export async function Soon({ view, wait = 1200 }: { view: Promise<ReactNode>; wait?: number }) {
  // 늦게 실패해도 아래의 Late가 다시 받아 오류 화면으로 넘긴다.
  view.catch(() => {});
  const late = Symbol();
  const first = await Promise.race([view, new Promise<typeof late>((done) => setTimeout(() => done(late), wait))]);
  return first === late ? <Suspense fallback={<Waiting />}><Late view={view} /></Suspense> : (first as ReactNode);
}
