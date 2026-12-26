import type { MetadataRoute } from 'next';
import { ASKED } from '../lib/answers.ts';
import { PLACES } from '../lib/places.ts';
import { QUESTIONS } from '../lib/questions.ts';
import { hrefOf, slugOf } from '../lib/search.ts';
import { siteUrl } from '../lib/site.ts';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/quiet', '/map', '/check', '/demo', ...ASKED.map((q) => `/ask/${q.slug}`), ...QUESTIONS.map((q) => `/go/${encodeURIComponent(q.key)}`), ...PLACES.map((p) => hrefOf(p)), ...PLACES.filter((p) => p.fun).map((p) => `/fix/${encodeURIComponent(slugOf(p))}`)];
  return paths.map((path) => ({ url: siteUrl() + path }));
}
