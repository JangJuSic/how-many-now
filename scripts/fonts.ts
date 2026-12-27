// 글꼴을 public/fonts에 모은다. 글꼴 규칙은 커서 꾸밈과 함께 첫 HTML에 넣지 않고 따로 받게 한다.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const OUT = new URL('../public/fonts/', import.meta.url);
const FONTS = { 'gothic-a1': [400, 700, 800], 'nanum-myeongjo': [400, 800] };

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const rules: string[] = [];
for (const [name, weights] of Object.entries(FONTS)) {
  const from = new URL(`../node_modules/@fontsource/${name}/`, import.meta.url);
  for (const weight of weights) {
    const css = await readFile(new URL(`${weight}.css`, from), 'utf8');
    for (const [, file] of css.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)/g)) await cp(new URL(`files/${file}`, from), new URL(file, OUT));
    rules.push(css.replace(/,\s*url\([^)]+\.woff\) format\('woff'\)/g, '').replaceAll('./files/', './').replace(/\/\*.*?\*\/\s*/g, ''));
  }
}
await writeFile(new URL('fonts.css', OUT), rules.join('\n'));
