import Link from 'next/link';
import { PLACES } from '../lib/places.ts';
import { shortName } from '../lib/search.ts';
import { SITE_NAME } from '../lib/site.ts';

export function SearchBar({ value = '', title, lead }: { value?: string; title?: string; lead?: string }) {
  const names = PLACES.filter((p) => p.fun).flatMap((p) => [shortName(p), ...p.inside]);
  return (
    <header className="top">
      <form action="/search" role="search" className="wrap search">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        {title && <h1>{title}</h1>}
        {lead && <p className="when">{lead}</p>}
        <label htmlFor="q" className={title ? 'hidden' : undefined}>어디로 놀러 가세요?</label>
        <div>
          <input id="q" name="q" list="names" defaultValue={value} placeholder="예: 서울숲, 경복궁" maxLength={40} autoComplete="off" required />
          <button type="submit">찾기</button>
        </div>
        <datalist id="names">
          {[...new Set(names)].map((n) => <option key={n} value={n} />)}
        </datalist>
      </form>
    </header>
  );
}
