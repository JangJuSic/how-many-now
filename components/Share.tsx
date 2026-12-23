'use client';

import { useEffect, useState } from 'react';

/** 보낼 글을 채워 공유 창을 연다. 받는 사람은 쓰는 사람이 직접 고른다. */
export function Share({ text, path, children }: { text: string; path?: string; children: string }) {
  const [note, setNote] = useState('');
  useEffect(() => setNote(''), [text]);
  const send = async () => {
    const url = path ? new URL(path, window.location.origin).href : window.location.href;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setNote('복사했어요. 대화방에 붙여 넣으세요');
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) setNote('보내지 못했어요');
    }
  };
  return <button type="button" onClick={send}>{note || children}</button>;
}
