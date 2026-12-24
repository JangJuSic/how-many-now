/** AI의 문장에서 조용하다고 말한 낱말에 줄을 긋는다. */
export function Said({ scene }: { scene: { text: string; word: string } }) {
  const i = scene.text.indexOf(scene.word);
  return <>{scene.text.slice(0, i)}<mark>{scene.word}</mark>{scene.text.slice(i + scene.word.length)}</>;
}
