/**
 * 게임이 읽어 주는 모든 글자·낱말·문장을 모아 녹음 대본(CSV)을 만듭니다.
 *   npx vite-node scripts/voice-list.ts
 * 결과: voice-script.csv (언어, 읽을 내용, 파일 이름)
 *
 * 실제 문제 생성기를 여러 시드로 돌려 화면에서 쓰는 소리(문제 읽기·정답 읽기·짝 맞추기·
 * 문장 듣기·글자 조립 완성)를 그대로 수집하므로, 콘텐츠를 추가하면 다시 실행하세요.
 * 만든 음성 파일은 src/assets/sounds/voice/ko|en/ 에 "파일 이름" 열 그대로 넣으면 됩니다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from '../src/games/registry';
import { createRng } from '../src/utils/random';
import { voiceKey } from '../src/services/speech';
import type { Question, Speakable } from '../src/games/types';
import type { Difficulty } from '../src/storage/schema';

const found = new Map<string, Speakable>();
const add = (s?: Speakable) => {
  if (!s || !s.text) return;
  const key = `${s.lang}:${voiceKey(s.text, s.lang)}`;
  if (!found.has(key)) found.set(key, s);
};

function collect(q: Question): void {
  if (q.kind === 'choice') {
    add(q.promptSpeak);
    add(q.answerSpeak);
  } else if (q.kind === 'order') {
    add(q.speak);
  } else if (q.kind === 'match') {
    q.pairs.forEach((p) => add(p.speak));
  } else if (q.kind === 'assemble') {
    add({ text: q.target, lang: 'ko' });
  }
}

// 보호자 설정의 음성 확인 버튼
add({ text: '사과', lang: 'ko' });
add({ text: 'apple', lang: 'en' });

const diffs: Difficulty[] = ['easy', 'normal', 'hard'];
const SEEDS = Number(process.env.SEEDS) || 1500;
for (const g of GAMES) {
  for (const d of diffs) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      try {
        g.generate({ difficulty: d, rng: createRng(seed * 7919 + d.length), count: g.length, recent: [] }).forEach(collect);
      } catch (err) {
        console.error(g.id, d, seed, err);
        process.exitCode = 1;
      }
    }
  }
}

if (process.exitCode) {
  // 일부 게임에서 문제 생성이 실패하면 목록이 빠지므로, 기존 대본을 덮어쓰지 않습니다.
  console.error('문제 생성 중 오류가 있어 voice-script.csv 를 만들지 않았습니다. 위 오류를 먼저 고치세요.');
  process.exit(1);
}

const rows = [...found.values()].sort((a, b) => (a.lang === b.lang ? voiceKey(a.text, a.lang).localeCompare(voiceKey(b.text, b.lang), a.lang) : a.lang === 'ko' ? -1 : 1));
const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const csv = ['언어,읽을 내용,파일 이름', ...rows.map((s) => [s.lang, s.text, `${s.lang}/${voiceKey(s.text, s.lang)}.mp3`].map(esc).join(','))].join('\n');
const out = path.resolve(process.cwd(), 'voice-script.csv');
fs.writeFileSync(out, '﻿' + csv + '\n', 'utf8'); // BOM: 엑셀에서 한글이 깨지지 않게
const ko = rows.filter((r) => r.lang === 'ko').length;
console.log(`voice-script.csv: 한국어 ${ko}개, 영어 ${rows.length - ko}개`);
