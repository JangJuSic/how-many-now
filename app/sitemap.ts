import type { MetadataRoute } from 'next';
import { PLACES } from '../lib/places.ts';
import { QUESTIONS } from '../lib/questions.ts';
import { hrefOf } from '../lib/search.ts';
import { siteUrl } from '../lib/site.ts';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/map', '/check', ...QUESTIONS.map((q) => `/go/${encodeURIComponent(q.key)}`), ...PLACES.map((p) => hrefOf(p))];
  return paths.map((path) => ({ url: siteUrl() + path }));
}
