const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

/** 가기 1시간 전에 울리는 달력 파일. 알림을 열면 그때의 새 예측이 나온다. */
export function alarmFile({ name, url, at, now, until = at + 2 * 3600e3, ride }: { /** 가는 데 걸리는 시간(분). 있으면 1시간 전 대신 나설 때 울린다. */ ride?: number; name: string; url: string; at: number; now: number; until?: number }) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//how-many-now//KO', 'BEGIN:VEVENT',
    `UID:${at}-${encodeURIComponent(name).replace(/%/g, '')}@how-many-now`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(until)}`,
    `SUMMARY:${escape(`${name} 가기`)}`,
    `DESCRIPTION:${escape(`나서기 전에 지금 몇 명인지 다시 보세요\n${url}`)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-PT${ride ?? 60}M`, `DESCRIPTION:${escape(ride ? `${name}, 지금 나설 때예요. 그새 달라졌는지 보세요` : `${name}, 나서기 전에 지금 몇 명인지 보세요`)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
