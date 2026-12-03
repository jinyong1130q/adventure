import { consonants, koSentences, koWords, spellingItems, vowels, type Jamo, type KoWord } from '../../data';
import { compose, decompose, firstConsonant, hasSimpleBatchim } from '../../utils/hangul';
import { pick, sample, sampleAvoiding, shuffle, type Rng } from '../../utils/random';
import { josa } from '../../utils/josa';
import type { AssembleQuestion, ChoiceQuestion, GenerateOptions, MatchQuestion, OrderQuestion } from '../types';
import type { Difficulty } from '../../storage/schema';

const optionCount = (d: Difficulty, easy = 3, normal = 4, hard = 6) => (d === 'easy' ? easy : d === 'normal' ? normal : hard);

/** 모양이나 소리가 비슷해서 헷갈리기 쉬운 자음/모음 묶음 */
const SIMILAR_CONSONANTS = [
  ['ㄱ', 'ㅋ', 'ㄲ'],
  ['ㄷ', 'ㅌ', 'ㄸ', 'ㄴ', 'ㄹ'],
  ['ㅂ', 'ㅍ', 'ㅃ', 'ㅁ'],
  ['ㅅ', 'ㅆ', 'ㅈ', 'ㅊ', 'ㅉ'],
  ['ㅇ', 'ㅎ'],
];
const SIMILAR_VOWELS = [
  ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ'],
  ['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ'],
  ['ㅡ', 'ㅣ', 'ㅢ'],
  ['ㅐ', 'ㅔ', 'ㅒ', 'ㅖ'],
  ['ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ'],
];

function distractors(rng: Rng, answer: string, pool: string[], n: number, similarGroups: string[][], preferSimilar: boolean): string[] {
  const out: string[] = [];
  if (preferSimilar) {
    const group = similarGroups.find((g) => g.includes(answer)) ?? [];
    for (const c of shuffle(rng, group)) if (c !== answer && pool.includes(c) && out.length < n) out.push(c);
  }
  for (const c of shuffle(rng, pool)) if (c !== answer && !out.includes(c) && out.length < n) out.push(c);
  return out;
}

const jamoByChar = (c: string): Jamo | undefined => [...consonants, ...vowels].find((j) => j.char === c);

/* ------------------------------------------------------------------ */
/* 게임 1: 자음 친구 찾기                                                 */
/* ------------------------------------------------------------------ */
export function genConsonant({ difficulty, rng, count, recent }: GenerateOptions): ChoiceQuestion[] {
  const pool = consonants.filter((c) => difficulty === 'hard' || c.basic).map((c) => c.char);
  const words = koWords.filter((w) => {
    const fc = firstConsonant(w.word);
    return fc !== null && pool.includes(fc);
  });
  const keys = [
    ...words.map((w) => `w:${w.word}`),
    ...consonants.filter((c) => pool.includes(c.char)).map((c) => `n:${c.char}`),
  ];
  const chosen = sampleAvoiding(rng, keys, count, recent);
  const n = optionCount(difficulty);
  return chosen.map((key) => {
    if (key.startsWith('w:')) {
      const w = words.find((x) => `w:${x.word}` === key)!;
      const ans = firstConsonant(w.word)!;
      const j = jamoByChar(ans)!;
      const opts = shuffle(rng, [ans, ...distractors(rng, ans, pool, n - 1, SIMILAR_CONSONANTS, difficulty !== 'easy')]);
      return {
        kind: 'choice',
        id: `k-consonant:${key}`,
        prompt: `${josa(`‘${w.word}’`, '은/는')} 어떤 자음으로 시작할까요?`,
        promptSpeak: { text: w.word, lang: 'ko' },
        visual: { emoji: difficulty === 'hard' ? undefined : w.emoji, big: w.word, bigLang: 'ko' },
        options: opts.map((c) => ({ id: c, label: c })),
        answerId: ans,
        optionStyle: 'glyph',
        explanation: `${w.word}의 첫소리는 ${josa(`‘${ans}(${j.name})’`, '이에요/예요')}.`,
        answerSpeak: { text: j.name, lang: 'ko' },
        learn: [{ lang: 'ko', key: ans }, { lang: 'ko', key: w.word }],
      } satisfies ChoiceQuestion;
    }
    const j = consonants.find((c) => `n:${c.char}` === key)!;
    const opts = shuffle(rng, [j.char, ...distractors(rng, j.char, pool, n - 1, SIMILAR_CONSONANTS, difficulty !== 'easy')]);
    return {
      kind: 'choice',
      id: `k-consonant:${key}`,
      prompt: `${josa(`‘${j.name}’`, '을/를')} 찾아 주세요!`,
      promptSpeak: { text: j.name, lang: 'ko' },
      visual: {
        big: j.name,
        bigLang: 'ko',
        emoji: difficulty === 'easy' ? j.emoji : undefined,
        sub: difficulty === 'easy' ? `${j.example}의 첫소리예요` : undefined,
      },
      options: opts.map((c) => ({ id: c, label: c })),
      answerId: j.char,
      optionStyle: 'glyph',
      explanation: `‘${j.char}’의 이름은 ${josa(`‘${j.name}’`, '이에요/예요')}. ${j.example}의 첫소리예요.`,
      answerSpeak: { text: j.name, lang: 'ko' },
      learn: [{ lang: 'ko', key: j.char }],
    } satisfies ChoiceQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 게임 2: 모음 놀이터                                                    */
/* ------------------------------------------------------------------ */
export function genVowel({ difficulty, rng, count, recent }: GenerateOptions): ChoiceQuestion[] {
  const pool = vowels.filter((v) => difficulty === 'hard' || v.basic).map((v) => v.char);
  const baseCons = consonants.filter((c) => c.basic).map((c) => c.char);
  const types = difficulty === 'easy' ? ['same', 'same', 'combine', 'example'] : difficulty === 'normal' ? ['same', 'combine', 'combine', 'example'] : ['combine', 'example', 'combine'];
  const keys = sampleAvoiding(rng, pool, count, recent.map((r) => r.split(':').pop() ?? ''));
  const n = optionCount(difficulty, 3, 4, 5);
  return keys.map((v, idx) => {
    const type = types[(idx + Math.floor(rng() * types.length)) % types.length];
    const j = jamoByChar(v)!;
    if (type === 'same') {
      const opts = shuffle(rng, [v, ...distractors(rng, v, pool, n - 1, SIMILAR_VOWELS, difficulty !== 'easy')]);
      return {
        kind: 'choice',
        id: `k-vowel:same:${v}`,
        prompt: '위에 있는 모음과 똑같은 모음을 찾아요!',
        promptSpeak: { text: j.name, lang: 'ko' },
        visual: { big: v, bigLang: 'ko', sub: `‘${j.name}’ 소리가 나요` },
        options: opts.map((c) => ({ id: c, label: c })),
        answerId: v,
        optionStyle: 'glyph',
        explanation: `${josa(`‘${v}’`, '은/는')} ‘${j.name}’ 소리가 나요. ${j.example}에 들어 있어요.`,
        answerSpeak: { text: j.name, lang: 'ko' },
        learn: [{ lang: 'ko', key: v }],
      } satisfies ChoiceQuestion;
    }
    if (type === 'combine') {
      const c = pick(rng, baseCons);
      const ans = compose(c, v)!;
      const others = distractors(rng, v, pool, n - 1, SIMILAR_VOWELS, true).map((ov) => compose(c, ov)!);
      const opts = shuffle(rng, [ans, ...others]);
      return {
        kind: 'choice',
        id: `k-vowel:combine:${c}${v}`,
        prompt: '자음과 모음을 합치면 어떤 글자가 될까요?',
        visual: { big: `${c} + ${v}`, bigLang: 'ko' },
        options: opts.map((s) => ({ id: s, label: s })),
        answerId: ans,
        optionStyle: 'glyph',
        explanation: `${josa(c, '과/와')} ${josa(v, '이/가')} 만나면 ${josa(`‘${ans}’`, '이/가')} 돼요.`,
        answerSpeak: { text: ans, lang: 'ko' },
        learn: [{ lang: 'ko', key: v }, { lang: 'ko', key: ans }],
      } satisfies ChoiceQuestion;
    }
    // example: 낱말 속 글자에 들어 있는 모음 (그 모음이 든 글자를 찾아 묻습니다)
    const first = Array.from(j.example).find((ch) => decompose(ch)?.jung === v) ?? j.example[0];
    const opts = shuffle(rng, [v, ...distractors(rng, v, pool, n - 1, SIMILAR_VOWELS, difficulty !== 'easy')]);
    return {
      kind: 'choice',
      id: `k-vowel:example:${v}`,
      prompt: `‘${j.example}’의 ‘${first}’에 들어 있는 모음은 무엇일까요?`,
      promptSpeak: { text: j.example, lang: 'ko' },
      visual: { emoji: difficulty === 'hard' ? undefined : j.emoji, big: j.example, bigLang: 'ko' },
      options: opts.map((c) => ({ id: c, label: c })),
      answerId: v,
      optionStyle: 'glyph',
      explanation: `‘${first}’에는 모음 ${josa(`‘${v}’`, '이/가')} 들어 있어요.`,
      answerSpeak: { text: j.name, lang: 'ko' },
      learn: [{ lang: 'ko', key: v }],
    } satisfies ChoiceQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 게임 3: 글자 조립소                                                    */
/* ------------------------------------------------------------------ */
interface SyllableSource {
  syl: string;
  word: KoWord;
}

function syllableSources(difficulty: Difficulty): SyllableSource[] {
  const basicC = consonants.filter((c) => c.basic).map((c) => c.char);
  const basicV = vowels.filter((v) => v.basic).map((v) => v.char);
  const map = new Map<string, SyllableSource>();
  for (const w of koWords) {
    for (const syl of w.word) {
      const d = decompose(syl);
      if (!d || map.has(syl)) continue;
      if (difficulty === 'easy' && (d.jong || !basicC.includes(d.cho) || !basicV.includes(d.jung))) continue;
      if (difficulty === 'normal' && d.jong) continue;
      if (difficulty === 'hard' && !hasSimpleBatchim(syl)) continue;
      map.set(syl, { syl, word: w });
    }
  }
  return Array.from(map.values());
}

export function genAssemble({ difficulty, rng, count, recent }: GenerateOptions): AssembleQuestion[] {
  const sources = syllableSources(difficulty);
  const recentSyl = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, sources, count, sources.filter((s) => recentSyl.includes(s.syl)));
  const allC = consonants.map((c) => c.char);
  const allV = vowels.map((v) => v.char);
  return chosen.map(({ syl, word }) => {
    const d = decompose(syl)!;
    const parts = d.jong ? [d.cho, d.jung, d.jong] : [d.cho, d.jung];
    const extraC = difficulty === 'easy' ? 1 : 2;
    const extraV = difficulty === 'easy' ? 1 : 2;
    const cPool = difficulty === 'easy' ? consonants.filter((c) => c.basic).map((c) => c.char) : allC;
    const vPool = difficulty === 'easy' ? vowels.filter((v) => v.basic).map((v) => v.char) : allV;
    const dc = distractors(rng, d.cho, cPool.filter((c) => !parts.includes(c)), extraC, SIMILAR_CONSONANTS, difficulty !== 'easy');
    const dv = distractors(rng, d.jung, vPool, extraV, SIMILAR_VOWELS, difficulty !== 'easy');
    const chars = shuffle(rng, [...parts, ...dc, ...dv]);
    const pos = word.word.indexOf(syl);
    const nth = ['첫', '두', '세', '네', '다섯'][pos] ?? `${pos + 1}`;
    const label = word.word.length > 1 ? `‘${word.word}’의 ${nth} 번째 글자 ‘${syl}’` : `‘${syl}’`;
    return {
      kind: 'assemble',
      id: `k-assemble:${syl}`,
      prompt: `${josa(label, '을/를')} 블록으로 만들어요!`,
      target: syl,
      parts,
      blocks: chars.map((c, i) => ({ id: `b${i}`, char: c })),
      word: word.word,
      emoji: word.emoji,
      learn: [{ lang: 'ko', key: syl }, ...parts.map((p) => ({ lang: 'ko' as const, key: p }))],
    } satisfies AssembleQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 게임 4: 그림과 낱말 연결                                               */
/* ------------------------------------------------------------------ */
export function genKoMatch({ difficulty, rng, count, recent }: GenerateOptions): MatchQuestion[] {
  const size = optionCount(difficulty, 3, 4, 5);
  const pool = difficulty === 'easy' ? koWords.filter((w) => w.word.length <= 3) : koWords;
  const recentWords = recent.flatMap((r) => r.split(':').pop()?.split(',') ?? []);
  const chosen = sampleAvoiding(rng, pool, size * count, pool.filter((w) => recentWords.includes(w.word)));
  const boards: MatchQuestion[] = [];
  for (let b = 0; b < count; b++) {
    const set = chosen.slice(b * size, b * size + size);
    if (set.length < size) break;
    boards.push({
      kind: 'match',
      id: `k-match:${set.map((w) => w.word).join(',')}`,
      prompt: '그림과 알맞은 낱말을 짝지어 주세요!',
      pairs: set.map((w) => ({ id: w.word, emoji: w.emoji, left: w.word, label: w.word, speak: { text: w.word, lang: 'ko' } })),
      leftMode: 'picture',
      labelLang: 'ko',
      learn: set.map((w) => ({ lang: 'ko', key: w.word })),
    });
  }
  return boards;
}

/* ------------------------------------------------------------------ */
/* 게임 5: 낱말 완성하기                                                  */
/* ------------------------------------------------------------------ */
const koWordSet = new Set(koWords.map((w) => w.word));
const allSyllables = Array.from(new Set(koWords.flatMap((w) => Array.from(w.word))));

export function genKoComplete({ difficulty, rng, count, recent }: GenerateOptions): ChoiceQuestion[] {
  const pool = koWords.filter((w) => w.word.length >= 2);
  const recentW = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, pool, count, pool.filter((w) => recentW.includes(w.word)));
  const n = optionCount(difficulty, 3, 4, 5);
  return chosen.map((w) => {
    const chars = Array.from(w.word);
    const blank = Math.floor(rng() * chars.length);
    const ans = chars[blank];
    const ad = decompose(ans)!;
    // 어려움: 첫소리나 모음이 같은 비슷한 글자를 선택지로
    let candidates = allSyllables.filter((s) => s !== ans);
    if (difficulty !== 'easy') {
      const similar = candidates.filter((s) => {
        const d = decompose(s);
        return d && (d.cho === ad.cho || d.jung === ad.jung);
      });
      if (similar.length >= n) candidates = similar;
    }
    const wrong: string[] = [];
    for (const s of shuffle(rng, candidates)) {
      const made = chars.map((c, i) => (i === blank ? s : c)).join('');
      if (koWordSet.has(made)) continue; // 다른 정답이 생기지 않게
      wrong.push(s);
      if (wrong.length >= n - 1) break;
    }
    const opts = shuffle(rng, [ans, ...wrong]);
    return {
      kind: 'choice',
      id: `k-complete:${w.word}`,
      prompt: difficulty === 'hard' ? '빈칸에 들어갈 글자를 골라 낱말을 완성해요!' : '그림을 보고 빈칸에 알맞은 글자를 골라요!',
      visual: {
        emoji: difficulty === 'hard' ? undefined : w.emoji,
        tiles: chars.map((c, i) => (i === blank ? null : c)),
        sub: difficulty === 'hard' ? `힌트: ${w.group}` : undefined,
      },
      options: opts.map((s) => ({ id: s, label: s })),
      answerId: ans,
      optionStyle: 'glyph',
      explanation: `정답은 ${josa(`‘${w.word}’`, '이에요/예요')}.`,
      answerSpeak: { text: w.word, lang: 'ko' },
      learn: [{ lang: 'ko', key: w.word }],
    } satisfies ChoiceQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 게임 6: 맞춤법 탐험                                                    */
/* ------------------------------------------------------------------ */
export function genSpelling({ difficulty, rng, count, recent }: GenerateOptions): ChoiceQuestion[] {
  const recentIds = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, spellingItems, count, spellingItems.filter((s) => recentIds.includes(s.id)));
  return chosen.map((s) => {
    const fill = (word: string) => s.sentence.replace(/○[○ ]*○|○/, word);
    if (difficulty === 'hard') {
      const opts = shuffle(rng, [
        { id: 'correct', label: fill(s.correct) },
        { id: 'wrong', label: fill(s.wrong) },
      ]);
      return {
        kind: 'choice',
        id: `k-spelling:${s.id}`,
        prompt: '바르게 쓴 문장을 골라요!',
        visual: { big: '어느 문장이 맞을까요?', bigLang: 'ko' },
        options: opts,
        answerId: 'correct',
        optionStyle: 'sentence',
        explanation: s.explanation,
        answerSpeak: { text: fill(s.correct), lang: 'ko' },
        learn: [{ lang: 'ko', key: s.correct }],
      } satisfies ChoiceQuestion;
    }
    const opts = shuffle(rng, [
      { id: 'correct', label: s.correct },
      { id: 'wrong', label: s.wrong },
    ]);
    return {
      kind: 'choice',
      id: `k-spelling:${s.id}`,
      prompt: '빈칸에 들어갈 바른 말을 골라요!',
      visual: { big: s.sentence.replace(/○[○ ]*○|○/, '☐'), bigLang: 'ko' },
      options: opts,
      answerId: 'correct',
      optionStyle: 'word',
      explanation: s.explanation,
      answerSpeak: { text: fill(s.correct), lang: 'ko' },
      learn: [{ lang: 'ko', key: s.correct }],
    } satisfies ChoiceQuestion;
  });
}

/* ------------------------------------------------------------------ */
/* 게임 7: 문장 만들기                                                    */
/* ------------------------------------------------------------------ */
export function genKoSentence({ difficulty, rng, count, recent }: GenerateOptions): OrderQuestion[] {
  const maxLen = difficulty === 'easy' ? 3 : difficulty === 'normal' ? 4 : 99;
  const minLen = difficulty === 'hard' ? 4 : 1;
  let pool = koSentences.filter((s) => s.words.length <= maxLen && s.words.length >= minLen);
  if (pool.length < count) pool = koSentences.filter((s) => s.words.length <= maxLen);
  const recentIds = recent.map((r) => r.split(':').pop() ?? '');
  const chosen = sampleAvoiding(rng, pool, count, pool.filter((s) => recentIds.includes(s.id)));
  return chosen.map((s) => {
    let cards = shuffle(rng, s.words.map((t, i) => ({ id: `c${i}`, text: t })));
    // 섞었는데 그대로면 한 번 더 섞기
    if (cards.map((c) => c.text).join(' ') === s.words.join(' ')) cards = cards.slice(1).concat(cards[0]);
    const sentence = s.words.join(' ');
    return {
      kind: 'order',
      id: `k-sentence:${s.id}`,
      prompt: '낱말 카드를 차례대로 놓아 문장을 만들어요!',
      pieces: s.words,
      accept: [s.words, ...(s.accept ?? [])],
      cards,
      joiner: ' ',
      emoji: difficulty === 'hard' ? undefined : s.emoji,
      lang: 'ko',
      speak: { text: sentence, lang: 'ko' },
      learn: [{ lang: 'ko', key: `문장:${s.id}` }],
    } satisfies OrderQuestion;
  });
}

export const _internal = { distractors, syllableSources, sample };
