import { describe, expect, it } from 'vitest';
import { consonants, enSentences, enWords, koSentences, koWords, letters, spellingItems, vowels, shopItems } from '../src/data';
import { compose, decompose, CHO, JUNG, JONG } from '../src/utils/hangul';
import { josa } from '../src/utils/josa';
import { GAMES, createSession } from '../src/games/registry';
import { createDailyChallenge } from '../src/games/daily';
import { createRng } from '../src/utils/random';
import { sanitizeSave, createDefaultSave } from '../src/storage/schema';
import type { Difficulty } from '../src/storage/schema';
import { bestOrderMatch } from '../src/games/puzzle/orderMatch';

describe('콘텐츠 최소 수량', () => {
  it('한글 자음·모음 40개 이상', () => expect(consonants.length + vowels.length).toBeGreaterThanOrEqual(40));
  it('한글 낱말 100개 이상', () => expect(koWords.length).toBeGreaterThanOrEqual(100));
  it('알파벳 26개', () => expect(letters.length).toBe(26));
  it('영어 단어 100개 이상', () => expect(enWords.length).toBeGreaterThanOrEqual(100));
  it('한글 문장 30개 이상', () => expect(koSentences.length).toBeGreaterThanOrEqual(30));
  it('영어 문장 30개 이상', () => expect(enSentences.length).toBeGreaterThanOrEqual(30));
});

describe('콘텐츠 정확성 점검', () => {
  it('자모 표기가 유니코드 호환 자모이고 중복이 없다', () => {
    const chars = [...consonants, ...vowels].map((j) => j.char);
    expect(new Set(chars).size).toBe(chars.length);
    consonants.forEach((c) => expect(CHO).toContain(c.char));
    vowels.forEach((v) => expect(JUNG).toContain(v.char));
  });
  it('자음 예시 낱말은 그 자음으로 시작한다', () => {
    consonants.forEach((c) => expect(decompose(c.example[0])!.cho, c.example).toBe(c.char));
  });
  it('모음 예시 낱말에 그 모음이 든 글자가 있다', () => {
    vowels.forEach((v) => {
      expect(Array.from(v.example).some((ch) => decompose(ch)?.jung === v.char), v.example).toBe(true);
    });
  });
  it('한글 낱말은 완성형 한글만 쓰고 중복이 없다', () => {
    const words = koWords.map((w) => w.word);
    expect(new Set(words).size).toBe(words.length);
    words.forEach((w) => Array.from(w).forEach((ch) => expect(decompose(ch), w).not.toBeNull()));
  });
  it('알파벳 예시 단어가 그 글자로 시작한다 (X 는 끝 글자)', () => {
    letters.forEach((l, i) => {
      expect(l.upper).toBe(String.fromCharCode(65 + i));
      expect(l.lower).toBe(l.upper.toLowerCase());
      if (l.upper === 'X') expect(l.word.includes('x')).toBe(true);
      else expect(l.word[0]).toBe(l.lower);
    });
  });
  it('영어 단어는 소문자 철자이고 중복이 없다', () => {
    const words = enWords.map((w) => w.word);
    expect(new Set(words).size).toBe(words.length);
    words.forEach((w) => expect(w).toMatch(/^[a-z]+$/));
  });
  it('문장 카드: 영어 문장은 대문자로 시작하고 문장부호로 끝난다', () => {
    enSentences.forEach((s) => {
      expect(s.words[0][0]).toMatch(/[A-Z]/);
      expect(s.words[s.words.length - 1]).toMatch(/[.?!]$/);
    });
    koSentences.forEach((s) => {
      expect(s.words[s.words.length - 1]).toMatch(/[.?!]$/);
      (s.accept ?? []).forEach((a) => expect([...a].sort()).toEqual([...s.words].sort()));
    });
  });
  it('맞춤법 문제는 문장에 빈칸이 있고 정답과 오답이 다르다', () => {
    spellingItems.forEach((s) => {
      expect(s.sentence).toContain('○');
      expect(s.correct).not.toBe(s.wrong);
    });
  });
  it('상점 아이템 id 중복 없음', () => {
    const ids = shopItems.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('한글 조합', () => {
  it('가~힣 전체 분해/조합이 일치한다', () => {
    for (let code = 0xac00; code <= 0xd7a3; code++) {
      const ch = String.fromCharCode(code);
      const d = decompose(ch)!;
      expect(compose(d.cho, d.jung, d.jong)).toBe(ch);
    }
    expect(JONG.length).toBe(28);
  });
  it('기본 조합 예', () => {
    expect(compose('ㄱ', 'ㅏ')).toBe('가');
    expect(compose('ㄴ', 'ㅏ')).toBe('나');
    expect(compose('ㄱ', 'ㅗ', 'ㅁ')).toBe('곰');
  });
});

describe('조사', () => {
  it('받침에 맞게 붙는다', () => {
    expect(josa('사과', '을/를')).toBe('사과를');
    expect(josa('당근', '을/를')).toBe('당근을');
    expect(josa('‘기린’', '은/는')).toBe('‘기린’은');
    expect(josa('ㄱ', '이/가')).toBe('ㄱ이');
    expect(josa('ㄴ', '이/가')).toBe('ㄴ이');
    expect(josa('ㅏ', '이/가')).toBe('ㅏ가');
    expect(josa('연필', '으로/로')).toBe('연필로');
  });
});

const DIFFS: Difficulty[] = ['easy', 'normal', 'hard'];
const koSet = new Set(koWords.map((w) => w.word));
const enSet = new Set(enWords.map((w) => w.word));

describe('문제 생성기', () => {
  for (const game of GAMES) {
    for (const diff of DIFFS) {
      it(`${game.title} (${diff}) — 20회 생성해도 올바른 문제`, () => {
        for (let seed = 1; seed <= 20; seed++) {
          const qs = createSession(game, diff, createRng(seed * 97 + diff.length));
          expect(qs.length).toBe(game.length);
          for (const q of qs) {
            expect(q.kind).toBe(game.kind);
            if (q.kind === 'choice') {
              const ids = q.options.map((o) => o.id);
              expect(new Set(ids).size, q.id).toBe(ids.length);
              expect(ids).toContain(q.answerId);
              expect(ids.length).toBeGreaterThanOrEqual(2);
              if (q.visual.tiles) {
                const filled = q.visual.tiles.map((t) => (t === null ? q.answerId : t)).join('');
                const set = game.land === 'korean' ? koSet : enSet;
                expect(set.has(filled), filled).toBe(true);
                // 오답으로 채웠을 때 다른 정답 낱말이 만들어지면 안 됨
                q.options
                  .filter((o) => o.id !== q.answerId)
                  .forEach((o) => expect(set.has(q.visual.tiles!.map((t) => (t === null ? o.id : t)).join(''))).toBe(false));
              }
            } else if (q.kind === 'assemble') {
              const [c, v, t] = q.parts;
              expect(compose(c, v, t ?? '')).toBe(q.target);
              const chars = q.blocks.map((b) => b.char);
              q.parts.forEach((p) => expect(chars).toContain(p));
            } else if (q.kind === 'order') {
              expect(q.accept[0]).toEqual(q.pieces);
              expect(q.cards.map((c) => c.text).sort()).toEqual([...q.pieces].sort());
              expect(q.cards.map((c) => c.text).join(' ')).not.toBe(q.pieces.join(' '));
            } else if (q.kind === 'match') {
              const labels = q.pairs.map((p) => p.label);
              expect(new Set(labels).size).toBe(labels.length);
              const lefts = q.pairs.map((p) => (q.leftMode === 'picture' ? p.emoji : p.left));
              expect(new Set(lefts).size).toBe(lefts.length);
            }
          }
        }
      });
    }
  }
});

describe('오늘의 도전', () => {
  it('8문제이고 같은 날짜는 같은 문제, 다른 날짜는 다른 문제', () => {
    for (const age of ['kinder', 'elem'] as const) {
      const a = createDailyChallenge('2026-12-03', age, []);
      const b = createDailyChallenge('2026-12-03', age, []);
      const c = createDailyChallenge('2026-12-04', age, []);
      expect(a.length).toBe(8);
      expect(a.map((q) => q.id)).toEqual(b.map((q) => q.id));
      expect(a.map((q) => q.id)).not.toEqual(c.map((q) => q.id));
      a.forEach((q) => {
        if (q.kind === 'choice') expect(q.options.map((o) => o.id)).toContain(q.answerId);
      });
    }
  });
  it('최근 문제는 피한다', () => {
    const first = createDailyChallenge('2026-12-03', 'elem', []);
    const second = createDailyChallenge('2026-12-03', 'elem', first.map((q) => q.id));
    const overlap = second.filter((q) => first.some((f) => f.id === q.id));
    expect(overlap.length).toBeLessThanOrEqual(1);
  });
});

describe('저장 데이터 검증', () => {
  it('손상된 값이 들어와도 기본값으로 복구', () => {
    expect(sanitizeSave(null)).toEqual(createDefaultSave());
    expect(sanitizeSave('garbage').stars).toBe(0);
    const s = sanitizeSave({ stars: -5, settings: { sfx: 9, difficultyMode: 'weird' }, games: { x: { best: 'a' } }, unlocked: [1, 'hat-party'] });
    expect(s.stars).toBe(0);
    expect(s.settings.sfx).toBe(1);
    expect(s.settings.difficultyMode).toBe('auto');
    expect(s.games.x.best).toBe(0);
    expect(s.unlocked).toContain('hat-party');
  });
  it('해금하지 않은 아이템 장착은 해제', () => {
    const s = sanitizeSave({ character: { selected: 'lulu', equipped: { hat: 'hat-crown' } } });
    expect(s.character.selected).toBe('lulu');
    expect(s.character.equipped.hat).toBeUndefined();
  });
});

describe('그림 파일', () => {
  it('콘텐츠에 쓴 모든 이모지에 SVG 그림이 있다 (없으면 npm run sync-emoji)', async () => {
    const fs = await import('node:fs');
    const { emojiFileName } = await import('../src/components/Emoji');
    const dir = new URL('../src/assets/images/emoji/', import.meta.url);
    const files = new Set(fs.readdirSync(dir).map((f: string) => f.replace('.svg', '')));
    const all = [
      ...koWords.map((w) => w.emoji),
      ...enWords.map((w) => w.emoji),
      ...letters.map((l) => l.emoji),
      ...consonants.map((c) => c.emoji),
      ...vowels.map((v) => v.emoji),
      ...koSentences.map((s) => s.emoji ?? ''),
      ...enSentences.map((s) => s.emoji ?? ''),
    ].filter(Boolean);
    const missing = all.filter((e) => !files.has(emojiFileName(e)));
    expect(missing).toEqual([]);
  });
});


describe('순서 맞추기 판정 (인정되는 다른 순서)', () => {
  const accept = [
    ['나는', '어제', '공원에서', '놀았어요.'],
    ['어제', '나는', '공원에서', '놀았어요.'],
  ];
  it('다른 인정 순서를 따라가면 그 순서 기준으로 맞은 앞부분을 센다', () => {
    const r = bestOrderMatch(accept, ['어제', '나는', '놀았어요.', '공원에서']);
    expect(r.prefix).toBe(2);
    expect(r.answer).toEqual(accept[1]);
  });
  it('기본 순서는 그대로 판정', () => {
    expect(bestOrderMatch(accept, ['나는', '공원에서', '어제', '놀았어요.']).prefix).toBe(1);
  });
  it('힌트용: 빈칸 앞까지만 보고 이어지는 답을 고른다', () => {
    const r = bestOrderMatch(accept, ['어제', null, null, null]);
    expect(r.answer[1]).toBe('나는');
  });
  it('하나도 안 맞으면 0', () => {
    expect(bestOrderMatch(accept, ['놀았어요.', '어제', '나는', '공원에서']).prefix).toBe(0);
  });
  it('실제 문장 데이터의 모든 accept 순서는 같은 카드 묶음이다', () => {
    for (const s of koSentences) {
      for (const a of s.accept ?? []) expect([...a].sort()).toEqual([...s.words].sort());
    }
  });
});
