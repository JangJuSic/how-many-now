import { ogImage, OG_SIZE } from '../../lib/og.tsx';
import { WHO } from '../../lib/who.ts';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = WHO.date.title;

export default function Image() {
  return ogImage(...(WHO.date.title.split(', ') as [string, string]));
}
