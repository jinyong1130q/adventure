import { enSentences, enWords, letters, type EnWord } from '../../data';
import { shuffle, sampleAvoiding, type Rng } from '../../utils/random';
import type { ChoiceQuestion, GenerateOptions, MatchQuestion, OrderQuestion } from '../types';
import type { Difficulty } from '../../storage/schema';
import { josa } from '../../utils/josa';

const optionCount = (d: Difficulty, easy = 3, normal = 4, hard = 6) => (d === 'easy' ? easy : d === 'normal' ? normal : hard);

const CONFUSABLE_LOWER = [
  ['b', 'd', 'p', 'q'],
  ['m', 'n', 'u', 'w', 'h'],
  ['i', 'l', 'j', 't'],
  ['c', 'e', 'o', 'a'],
  ['f', 't', 'k'],
  ['g', 'y', 'q', 'j'],
  ['v', 'w', 'y', 'x'],
];
const CONFUSABLE_UPPER = [
  ['B', 'D', 'P', 'R'],
  ['M', 'N', 'W', 'H'],
  ['I', 'L', 'J', 'T'],
  ['C', 'G', 'O', 'Q'],
  ['E', 'F', 'P'],
  ['V', 'W', 'Y', 'X'],
  ['K', 'X', 'Z'],
];
const UPPER = letters.map((l) => l.upper);
const LOWER = letters.map((l) => l.lower);

function pickOthers(rng: Rng, answer: string, pool: string[], n: number, groups: string[][], similar: boolean): string[] {
  const out: string[] = [];
  if (similar) {
    const g = groups.find((x) => x.includes(answer)) ?? [];
    for (const c of shuffle(rng, g)) if (c !== answer && out.length < n) out.push(c);
  }
  for (const c of shuffle(rng, pool)) if (c !== answer && !out.includes(c) && out.length < n) out.push(c);
  return out;
}

/* ------------------------------------------------------------------ */
/* 영어 게임 1: 알파벳 찾기                                               */
/* ------------------------------------------------------------------ */
export function genAlphabet({ difficulty, rng, count, recent }: GenerateOptions): ChoiceQuestion[] {
  const types =
    difficulty === 'easy' ? ['same', 'toLower', 'same'] : difficulty === 'normal' ? ['toLower', 'toUpper', 'next'] : ['toUpper', 'next', 'toLower'];
  const recentL = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, letters, count, letters.filter((l) => recentL.includes(l.upper)));
  const n = optionCount(difficulty);
  const similar = difficulty !== 'easy';
  return chosen.map((l, idx) => {
    let type = types[(idx + Math.floor(rng() * 3)) % types.length];
    if (type === 'next' && l.upper === 'A') type = 'toLower';
    const base = {
      kind: 'choice' as const,
      optionStyle: 'glyph' as const,
      learn: [{ lang: 'en' as const, key: l.upper }],
      answerSpeak: { text: l.upper, lang: 'en' as const },
      explanation: l.upper === 'X' ? `X x는 ${l.word}(${l.meaning})의 끝에 있는 글자예요.` : `${l.upper} ${l.lower}${'LMNR'.includes(l.upper) ? '은' : '는'} ${l.word}(${l.meaning})의 첫 글자예요.`,
    };
    if (type === 'same') {
      const opts = shuffle(rng, [l.upper, ...pickOthers(rng, l.upper, UPPER, n - 1, CONFUSABLE_UPPER, similar)]);
      return {
        ...base,
        id: `e-alphabet:same:${l.upper}`,
        prompt: '똑같은 알파벳을 찾아요!',
        promptSpeak: { text: l.upper, lang: 'en' },
        visual: { big: l.upper, bigLang: 'en', emoji: l.emoji, sub: `${l.word} (${l.meaning})` },
        options: opts.map((c) => ({ id: c, label: c, lang: 'en' as const })),
        answerId: l.upper,
      } satisfies ChoiceQuestion;
    }
    if (type === 'toLower') {
      const opts = shuffle(rng, [l.lower, ...pickOthers(rng, l.lower, LOWER, n - 1, CONFUSABLE_LOWER, similar)]);
      return {
        ...base,
        id: `e-alphabet:lower:${l.upper}`,
        prompt: `대문자 ${l.upper}의 소문자 친구를 찾아요!`,
        promptSpeak: { text: l.upper, lang: 'en' },
        visual: { big: l.upper, bigLang: 'en', emoji: difficulty === 'easy' ? l.emoji : undefined },
        options: opts.map((c) => ({ id: c, label: c, lang: 'en' as const })),
        answerId: l.lower,
      } satisfies ChoiceQuestion;
    }
    if (type === 'toUpper') {
      const opts = shuffle(rng, [l.upper, ...pickOthers(rng, l.upper, UPPER, n - 1, CONFUSABLE_UPPER, similar)]);
      return {
        ...base,
        id: `e-alphabet:upper:${l.upper}`,
        prompt: `소문자 ${l.lower}의 대문자 친구를 찾아요!`,
        promptSpeak: { text: l.upper, lang: 'en' },
        visual: { big: l.lower, bigLang: 'en' },
        options: opts.map((c) => ({ id: c, label: c, lang: 'en' as const })),
        answerId: l.upper,
      } satisfies ChoiceQuestion;
    }
    // next: 앞의 두 글자 다음에 오는 글자
    const i = UPPER.indexOf(l.upper);
    const shown = UPPER.slice(Math.max(0, i - 2), i);
    const opts = shuffle(rng, [l.upper, ...pickOthers(rng, l.upper, UPPER, n - 1, [UPPER.slice(Math.max(0, i - 3), i + 4)], true)]);
    return {
      ...base,
      id: `e-alphabet:next:${l.upper}`,
      prompt: '다음에 올 알파벳은 무엇일까요?',
      visual: { big: `${shown.join(' ')} ?`, bigLang: 'en' },
      options: opts.map((c) => ({ id: c, label: c, lang: 'en' as const })),
      answerId: l.upper,
      explanation: `${shown.join(', ')} 다음에는 ${l.upper}${'LMNR'.includes(l.upper) ? '이' : '가'} 와요.`,
    } satisfies ChoiceQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 영어 게임 2: 알파벳 퍼즐 (순서대로 놓기)                               */
/* ------------------------------------------------------------------ */
export function genAlphabetPuzzle({ difficulty, rng, count, recent }: GenerateOptions): OrderQuestion[] {
  const len = difficulty === 'easy' ? 3 : difficulty === 'normal' ? 5 : 7;
  const starts = Array.from({ length: 26 - len + 1 }, (_, i) => i);
  const recentS = recent.map((r) => Number(r.split(':').pop()));
  const chosen = sampleAvoiding(rng, starts, count, starts.filter((s) => recentS.includes(s)));
  return chosen.map((start, qi) => {
    const lower = difficulty === 'hard' && qi % 2 === 1;
    const seq = (lower ? LOWER : UPPER).slice(start, start + len);
    let cards = shuffle(rng, seq.map((t, i) => ({ id: `c${i}`, text: t })));
    if (cards.map((c) => c.text).join('') === seq.join('')) cards = cards.slice(1).concat(cards[0]);
    return {
      kind: 'order',
      id: `e-puzzle:${start}`,
      prompt: '알파벳을 순서대로 놓아요!',
      pieces: seq,
      accept: [seq],
      cards,
      joiner: ' ',
      lang: 'en',
      learn: seq.map((s) => ({ lang: 'en' as const, key: s.toUpperCase() })),
    } satisfies OrderQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 영어 게임 3: 그림 영어 단어 (짝 맞추기)                                */
/* ------------------------------------------------------------------ */
export function genEnMatch({ difficulty, rng, count, recent }: GenerateOptions): MatchQuestion[] {
  const size = difficulty === 'easy' ? 3 : 4;
  const pool = difficulty === 'easy' ? enWords.filter((w) => w.word.length <= 5) : enWords;
  const recentWords = recent.flatMap((r) => r.split(':').pop()?.split(',') ?? []);
  const chosen = uniqueMeaning(sampleAvoiding(rng, pool, size * count * 2, pool.filter((w) => recentWords.includes(w.word))));
  const boards: MatchQuestion[] = [];
  for (let b = 0; b < count; b++) {
    const set = chosen.slice(b * size, b * size + size);
    if (set.length < size) break;
    boards.push({
      kind: 'match',
      id: `e-picture:${set.map((w) => w.word).join(',')}`,
      prompt: difficulty === 'hard' ? '우리말 뜻과 알맞은 영어 단어를 짝지어 주세요!' : '그림과 알맞은 영어 단어를 짝지어 주세요!',
      pairs: set.map((w) => ({ id: w.word, emoji: w.emoji, left: w.meaning, label: w.word, speak: { text: w.word, lang: 'en' } })),
      leftMode: difficulty === 'hard' ? 'text' : 'picture',
      labelLang: 'en',
      learn: set.map((w) => ({ lang: 'en', key: w.word })),
    });
  }
  return boards;
}

function uniqueMeaning(list: EnWord[]): EnWord[] {
  const seen = new Set<string>();
  return list.filter((w) => {
    const m = w.meaning.replace(/\(.*\)/, '');
    if (seen.has(m)) return false;
    seen.add(m);
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* 영어 게임 4: 영어 단어 완성                                            */
/* ------------------------------------------------------------------ */
const enWordSet = new Set(enWords.map((w) => w.word));

export function genEnComplete({ difficulty, rng, count, recent }: GenerateOptions): ChoiceQuestion[] {
  const pool = enWords.filter((w) => /^[a-z]+$/.test(w.word) && w.word.length >= 3 && (difficulty !== 'easy' || w.word.length <= 5));
  const recentW = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, pool, count, pool.filter((w) => recentW.includes(w.word)));
  const n = optionCount(difficulty, 3, 4, 5);
  return chosen.map((w) => {
    const chars = Array.from(w.word);
    const blank = Math.floor(rng() * chars.length);
    const ans = chars[blank];
    const vowelsSet = ['a', 'e', 'i', 'o', 'u'];
    const groupPool = difficulty !== 'easy' && vowelsSet.includes(ans) ? vowelsSet : LOWER;
    const wrong: string[] = [];
    for (const c of shuffle(rng, groupPool.length >= n ? groupPool : LOWER)) {
      if (c === ans || wrong.includes(c)) continue;
      const made = chars.map((x, i) => (i === blank ? c : x)).join('');
      if (enWordSet.has(made)) continue;
      wrong.push(c);
      if (wrong.length >= n - 1) break;
    }
    for (const c of shuffle(rng, LOWER)) {
      if (wrong.length >= n - 1) break;
      const made = chars.map((x, i) => (i === blank ? c : x)).join('');
      if (c !== ans && !wrong.includes(c) && !enWordSet.has(made)) wrong.push(c);
    }
    const opts = shuffle(rng, [ans, ...wrong]);
    return {
      kind: 'choice',
      id: `e-complete:${w.word}`,
      prompt: '빈칸에 알맞은 알파벳을 골라 단어를 완성해요!',
      visual: {
        emoji: difficulty === 'hard' ? undefined : w.emoji,
        tiles: chars.map((c, i) => (i === blank ? null : c)),
        sub: difficulty === 'easy' ? undefined : `뜻: ${w.meaning}`,
      },
      options: opts.map((c) => ({ id: c, label: c, lang: 'en' as const })),
      answerId: ans,
      optionStyle: 'glyph',
      explanation: `${w.word}의 뜻은 ${josa(`‘${w.meaning}’`, '이에요/예요')}.`,
      answerSpeak: { text: w.word, lang: 'en' },
      learn: [{ lang: 'en', key: w.word }],
    } satisfies ChoiceQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 영어 게임 5: 영어 단어 맞히기                                          */
/* ------------------------------------------------------------------ */
export function genEnWord({ difficulty, rng, count, recent }: GenerateOptions): ChoiceQuestion[] {
  const recentW = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, enWords, count, enWords.filter((w) => recentW.includes(w.word)));
  const n = optionCount(difficulty, 3, 4, 5);
  return chosen.map((w) => {
    // 어려움: 같은 무리(동물, 음식 …)에서 헷갈리는 선택지를 고릅니다.
    const sameGroup = enWords.filter((x) => x.group === w.group && x.word !== w.word && x.meaning !== w.meaning);
    const otherPool = difficulty === 'hard' && sameGroup.length >= n - 1 ? sameGroup : enWords.filter((x) => x.word !== w.word && x.meaning !== w.meaning);
    const wrong = shuffle(rng, otherPool).slice(0, n - 1);
    const opts = shuffle(rng, [w, ...wrong]);
    return {
      kind: 'choice',
      id: `e-word:${w.word}`,
      prompt: difficulty === 'hard' ? `${josa(`‘${w.meaning}’`, '을/를')} 영어로 무엇이라고 할까요?` : '그림에 알맞은 영어 단어를 골라요!',
      visual: {
        emoji: difficulty === 'hard' ? undefined : w.emoji,
        big: difficulty === 'hard' ? w.meaning : undefined,
        bigLang: 'ko',
        sub: difficulty === 'easy' ? w.meaning : undefined,
      },
      options: opts.map((x) => ({ id: x.word, label: x.word, lang: 'en' as const })),
      answerId: w.word,
      optionStyle: 'word',
      explanation: `${w.word} = ${w.meaning}`,
      answerSpeak: { text: w.word, lang: 'en' },
      learn: [{ lang: 'en', key: w.word }],
    } satisfies ChoiceQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 영어 게임 6: 영어 문장 만들기                                          */
/* ------------------------------------------------------------------ */
export function genEnSentence({ difficulty, rng, count, recent }: GenerateOptions): OrderQuestion[] {
  const maxLen = difficulty === 'easy' ? 3 : difficulty === 'normal' ? 4 : 99;
  const minLen = difficulty === 'hard' ? 4 : 1;
  let pool = enSentences.filter((s) => s.words.length <= maxLen && s.words.length >= minLen);
  if (pool.length < count) pool = enSentences.filter((s) => s.words.length <= maxLen);
  const recentIds = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, pool, count, pool.filter((s) => recentIds.includes(s.id)));
  return chosen.map((s) => {
    let cards = shuffle(rng, s.words.map((t, i) => ({ id: `c${i}`, text: t })));
    if (cards.map((c) => c.text).join(' ') === s.words.join(' ')) cards = cards.slice(1).concat(cards[0]);
    return {
      kind: 'order',
      id: `e-sentence:${s.id}`,
      prompt: '영어 단어 카드를 차례대로 놓아 문장을 만들어요!',
      pieces: s.words,
      accept: [s.words],
      cards,
      joiner: ' ',
      emoji: difficulty === 'hard' ? undefined : s.emoji,
      meaning: s.meaning,
      lang: 'en',
      speak: { text: s.words.join(' '), lang: 'en' },
      learn: [{ lang: 'en', key: `sentence:${s.id}` }],
    } satisfies OrderQuestion;
  });
}
