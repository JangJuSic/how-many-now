const CLOUD = 'M6.5 18.5a4 4 0 0 1 .3-8A5.5 5.5 0 0 1 17.3 11a3.8 3.8 0 0 1 .2 7.5z';
const RAYS = 'M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1';

/** 하늘 그림. 뜻은 곁의 글자나 단추 이름이 말하므로 그림에는 이름을 붙이지 않는다. */
export function SkyMark({ sky }: { sky: string }) {
  const falling = /눈/.test(sky) ? 'M8 20.5v.1M12 22v.1M16 20.5v.1' : /[비빗]/.test(sky) ? 'M8.5 20.2l-1 2.3M12.5 20.2l-1 2.3M16.5 20.2l-1 2.3' : '';
  return (
    <svg className="sky-mark" viewBox="0 0 24 24" aria-hidden="true">
      {sky === '맑음' ? <><circle cx="12" cy="12" r="4.2" /><path d={RAYS} /></> : (
        <>
          {sky === '구름 많음' && <path d="M12.6 6.2a4 4 0 0 1 7.2 3.2M15.6 2v1.6M21 4.2l-1.2 1.2M10.6 3.8l1 1.2" />}
          <path className={sky === '구름 많음' ? undefined : 'full'} d={CLOUD} />
          {falling && <path className="fall" d={falling} />}
        </>
      )}
    </svg>
  );
}
