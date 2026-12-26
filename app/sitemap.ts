import type { MetadataRoute } from 'next';
import { ASKED } from '../lib/answers.ts';
import { PLACES } from '../lib/places.ts';
import { QUESTIONS } from '../lib/questions.ts';
import { hrefOf } from '../lib/search.ts';
import { siteUrl } from '../lib/site.ts';
import { pathOf, SPOTS } from '../lib/spots.ts';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/quiet', '/map', '/check', '/demo', ...ASKED.map((q) => `/ask/${q.slug}`), ...QUESTIONS.map((q) => `/go/${encodeURIComponent(q.key)}`), ...PLACES.map((p) => hrefOf(p)), ...SPOTS.map(pathOf)];
  return paths.map((path) => ({ url: siteUrl() + path }));
}
