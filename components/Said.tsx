/** AI의 문장에서 조용하다고 말한 낱말에 줄을 긋는다. 빠진 말이 있으면 그 어절 앞에 끼워 넣는다. */
export function Said({ scene, missing }: { scene: { text: string; word: string }; missing?: string }) {
  const i = scene.text.indexOf(scene.word);
  const start = scene.text.lastIndexOf(' ', i) + 1;
  return <>{scene.text.slice(0, start)}{missing && <><ins>{missing}</ins> </>}{scene.text.slice(start, i)}<mark>{scene.word}</mark>{scene.text.slice(i + scene.word.length)}</>;
}
