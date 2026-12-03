/**
 * 게임 소스·콘텐츠에서 쓰는 이모지를 찾아 Twemoji SVG 파일을 src/assets/images/emoji 로 복사합니다.
 * 콘텐츠(JSON)에 새 이모지를 넣었다면 `npm run sync-emoji` 를 한 번 실행하세요.
 * Twemoji 그래픽: Copyright Twitter, Inc and other contributors, CC-BY 4.0
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const outDir = path.join(srcDir, 'assets', 'images', 'emoji');
const twDir = path.join(root, 'node_modules', '@twemoji', 'svg');

export function emojiFileName(text) {
  const raw = text.includes('‍') ? text : text.replace(/️/g, '');
  return Array.from(raw)
    .map((c) => c.codePointAt(0).toString(16))
    .join('-');
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (p.startsWith(outDir)) continue;
      walk(p, out);
    } else if (/\.(tsx?|json)$/.test(e.name)) out.push(p);
  }
  return out;
}

const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
const found = new Set();
for (const file of walk(srcDir)) {
  const text = fs.readFileSync(file, 'utf8');
  for (const { segment } of seg.segment(text)) {
    if (/\p{Extended_Pictographic}/u.test(segment)) found.add(segment);
  }
}

fs.mkdirSync(outDir, { recursive: true });
const missing = [];
let copied = 0;
for (const e of found) {
  const name = emojiFileName(e) + '.svg';
  const from = path.join(twDir, name);
  if (fs.existsSync(from)) {
    fs.copyFileSync(from, path.join(outDir, name));
    copied++;
  } else missing.push(`${e} (${name})`);
}
console.log(`이모지 ${found.size}종 발견, ${copied}개 복사`);
if (missing.length) console.log('Twemoji 에 없는 문자(텍스트로 표시됨):', missing.join(', '));
