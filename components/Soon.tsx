import { Suspense, type ReactNode } from 'react';
import { Waiting } from './Waiting.tsx';

const Late = async ({ view }: { view: Promise<ReactNode> }) => await view;

/** 자료를 기다렸다가 첫 HTML에 바로 담는다. 유난히 늦을 때만 기다린다는 말을 먼저 보여주고 뒤에 채운다. */
export async function Soon({ view, wait = 6000, fallback = <Waiting /> }: { view: Promise<ReactNode>; wait?: number; fallback?: ReactNode }) {
  // 늦게 실패해도 아래의 Late가 다시 받아 오류 화면으로 넘긴다.
  view.catch(() => {});
  const late = Symbol();
  const first = await Promise.race([view, new Promise<typeof late>((done) => setTimeout(() => done(late), wait))]);
  return first === late ? <Suspense fallback={fallback}><Late view={view} /></Suspense> : (first as ReactNode);
}
