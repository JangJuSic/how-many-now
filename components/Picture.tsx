'use client';

import { useState } from 'react';

/** 지금 보고 있는 장면을 그림으로 보낸다. 그림을 보낼 수 없는 기기에서는 새 창에 연다. */
export function Picture({ src }: { src: string }) {
  const [note, setNote] = useState('');
  const send = async () => {
    setNote('그림 만드는 중');
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error();
      const file = new File([await res.blob()], 'how-many-now.png', { type: 'image/png' });
      setNote('');
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else window.open(src, '_blank', 'noopener');
    } catch (e) {
      setNote(e instanceof Error && e.name === 'AbortError' ? '' : '그림을 못 만들었어요');
    }
  };
  return <button type="button" className="plain" onClick={send}>{note || '이 말을 그림으로 보내기'}</button>;
}
