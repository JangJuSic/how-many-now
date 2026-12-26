import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { rollOf } from '../lib/tilt.ts';

type Asks = { requestPermission?: () => Promise<PermissionState> };

/**
 * 그림이 보이는 동안 휴대폰이 옆으로 기운 정도를 알려 준다.
 * 아이폰은 사람이 눌러야 켤 수 있어 'ask'이고, 기울기를 재지 못하는 기기에서는 'off'로 남는다.
 */
export function useTilt(view: RefObject<HTMLElement | null>, onRoll: (roll: number) => void) {
  const [state, setState] = useState<'off' | 'ask' | 'on'>('off');
  const latest = useRef(onRoll);
  useEffect(() => { latest.current = onRoll; });

  useEffect(() => {
    if (!view.current || typeof DeviceOrientationEvent === 'undefined' || !window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let seen = false;
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.6 });
    watch.observe(view.current);
    const move = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      setState('on');
      if (seen) latest.current(rollOf(e.beta, e.gamma, window.screen.orientation?.angle ?? 0));
    };
    window.addEventListener('deviceorientation', move);
    // 허락 없이 값이 오는 휴대폰도 있어, 잠깐 기다려도 안 올 때만 켜는 단추를 보인다.
    const wait = setTimeout(() => {
      if ((DeviceOrientationEvent as unknown as Asks).requestPermission) setState((now) => (now === 'on' ? now : 'ask'));
    }, 700);
    return () => { clearTimeout(wait); watch.disconnect(); window.removeEventListener('deviceorientation', move); };
  }, [view]);

  // 허락하면 위의 move로 값이 오면서 'on'이 된다. 거절하면 단추를 치운다.
  const ask = useCallback(async () => {
    setState('off');
    await (DeviceOrientationEvent as unknown as Asks).requestPermission!().catch(() => 'denied');
  }, []);
  return { state, ask };
}
