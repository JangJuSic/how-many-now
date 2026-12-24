import { ogImage, OG_SIZE } from '../../lib/og.tsx';
import { WHO } from '../../lib/who.ts';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = WHO.family.title;

export default function Image() {
  return ogImage(...(WHO.family.title.split(', ') as [string, string]));
}
