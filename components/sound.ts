import { useCallback, useEffect, useRef, useState } from 'react';
import type { Level } from '../lib/crowd.ts';
import { loudness, murmur } from '../lib/murmur.ts';

const RATE = 22050;
const SECONDS = 7;

type Player = { context: AudioContext; few: GainNode; many: GainNode };

function start(): Player {
  // 아이폰은 무음 스위치가 켜져 있으면 웅성거림만 꺼지고 목소리는 나온다. 둘이 같이 들리게 한다.
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  const context = new AudioContext();
  const limit = context.createDynamicsCompressor();
  limit.threshold.value = -8;
  limit.connect(context.destination);
  const layer = (people: number) => {
    const wave = murmur(RATE, SECONDS, people);
    const buffer = context.createBuffer(1, wave.length, RATE);
    buffer.copyToChannel(wave, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(limit);
    source.start();
    return gain;
  };
  return { context, few: layer(3), many: layer(22) };
}

const korean = () => speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('ko'));

/**
 * 켜 두면 그 시각의 웅성거림이 이어지고, 시각이 바뀔 때마다 기기의 목소리가 AI의 말을 다시 읽는다.
 * 목소리의 크기는 늘 같다. 말이 들리는지는 웅성거림의 크기만으로 정해진다.
 */
export function useSound(text: string, level: Level, share: number, /** 시간이 지나가는 중이면 다 지나간 뒤에 읽는다 */ passing: boolean) {
  const [on, setOn] = useState(false);
  const [mute, setMute] = useState(false);
  const player = useRef<Player>(undefined);

  const stop = useCallback(() => {
    setOn(false);
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    void player.current?.context.close();
    player.current = undefined;
  }, []);

  const toggle = useCallback(() => {
    if (player.current) return stop();
    try {
      player.current = start();
    } catch {
      return; // 소리를 못 내는 기기에서는 그림만 쓴다.
    }
    // 아이폰은 누른 그 순간에 한 번 말해야 그다음부터 목소리가 나온다.
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.speak(new SpeechSynthesisUtterance(''));
    void player.current.context.resume();
    setOn(true);
  }, [stop]);

  useEffect(() => {
    const p = player.current;
    if (!on || !p) return;
    // 0.1로 맞춘 소리를 그 시각의 크기로 바꾼다. 여유로울 때는 몇 사람의 소리만 남긴다.
    const size = loudness(level, share) * 10;
    const now = p.context.currentTime;
    p.few.gain.setTargetAtTime(level === '여유' ? size : 0, now, 0.25);
    p.many.gain.setTargetAtTime(level === '여유' ? 0 : size, now, 0.25);
  }, [on, level, share]);

  useEffect(() => {
    if (!on || passing) return;
    if (typeof speechSynthesis === 'undefined') return setMute(true);
    let timer = setTimeout(() => read(1), 700);
    // 웅성거림에 묻힌 것을 알아채도록 세 번까지 읽는다.
    const read = (time: number) => {
      const voice = korean();
      setMute(!voice && speechSynthesis.getVoices().length > 0);
      const said = new SpeechSynthesisUtterance(text);
      said.lang = 'ko-KR';
      if (voice) said.voice = voice;
      said.volume = 0.6;
      said.rate = 0.95;
      said.onend = () => { if (time < 3) timer = setTimeout(() => read(time + 1), 1500); };
      latest = said;
      speechSynthesis.cancel();
      speechSynthesis.speak(said);
    };
    let latest: SpeechSynthesisUtterance | undefined;
    return () => { clearTimeout(timer); if (latest) latest.onend = null; };
  }, [on, passing, text, level, share]);

  useEffect(() => {
    const hide = () => { if (document.hidden && player.current) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); if (player.current) stop(); };
  }, [stop]);

  return { on, mute, toggle };
}
