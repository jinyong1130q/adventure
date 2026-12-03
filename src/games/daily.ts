import { enWords, koWords } from '../data';
import type { AgeMode, Difficulty } from '../storage/schema';
import { createRng, sampleAvoiding, seedFromString, shuffle } from '../utils/random';
import { josa } from '../utils/josa';
import { genAlphabet, genEnComplete, genEnWord } from './english/generators';
import { genConsonant, genKoComplete, genSpelling, genVowel } from './korean/generators';
import type { ChoiceQuestion, Question } from './types';

/**
 * 오늘의 도전: 날짜를 시드로 삼아 인터넷 없이도 매일 같은 문제 세트를 만듭니다.
 * 한글 3 + 영어 3 + 종합 2 = 8문제. 최근 14일 동안 나온 문제는 피합니다.
 */
export function createDailyChallenge(dateKey: string, age: AgeMode, recentIds: string[]): Question[] {
  const rng = createRng(seedFromString(`daily:${dateKey}:${age}`));
  const difficulty: Difficulty = age === 'kinder' ? 'easy' : 'normal';
  const opts = (count: number) => ({ difficulty, rng, count, recent: recentIds });

  const korean: Question[] =
    age === 'kinder'
      ? [...genConsonant(opts(2)), ...genVowel(opts(1))]
      : [...genKoComplete(opts(2)), ...genSpelling(opts(1))];
  const english: Question[] =
    age === 'kinder' ? [...genAlphabet(opts(2)), ...genEnWord({ ...opts(1), difficulty: 'easy' })] : [...genEnWord(opts(2)), ...genEnComplete(opts(1))];

  // 종합: 우리말 ↔ 영어
  const both = enWords.filter((e) => koWords.some((k) => k.word === e.meaning));
  const picked = sampleAvoiding(
    rng,
    both,
    2,
    both.filter((b) => recentIds.some((r) => r.endsWith(`:${b.word}`))),
  );
  const mixed: ChoiceQuestion[] = picked.map((e, i) => {
    const n = age === 'kinder' ? 3 : 4;
    if (i === 0) {
      const wrong = shuffle(rng, enWords.filter((x) => x.word !== e.word && x.meaning !== e.meaning)).slice(0, n - 1);
      return {
        kind: 'choice',
        id: `daily-mix:ko2en:${e.word}`,
        prompt: `${josa(`‘${e.meaning}’`, '을/를')} 영어로 하면 무엇일까요?`,
        visual: { emoji: e.emoji, big: e.meaning, bigLang: 'ko' },
        options: shuffle(rng, [e, ...wrong]).map((x) => ({ id: x.word, label: x.word, lang: 'en' as const })),
        answerId: e.word,
        optionStyle: 'word',
        explanation: `${e.meaning} = ${e.word}`,
        answerSpeak: { text: e.word, lang: 'en' },
        learn: [{ lang: 'en', key: e.word }, { lang: 'ko', key: e.meaning }],
      };
    }
    const wrong = shuffle(rng, koWords.filter((k) => k.word !== e.meaning)).slice(0, n - 1);
    return {
      kind: 'choice',
      id: `daily-mix:en2ko:${e.word}`,
      prompt: `‘${e.word}’의 우리말 뜻은 무엇일까요?`,
      promptSpeak: { text: e.word, lang: 'en' },
      visual: { big: e.word, bigLang: 'en', emoji: age === 'kinder' ? e.emoji : undefined },
      options: shuffle(rng, [{ word: e.meaning }, ...wrong]).map((k) => ({ id: k.word, label: k.word, lang: 'ko' as const })),
      answerId: e.meaning,
      optionStyle: 'word',
      explanation: `${e.word} = ${e.meaning}`,
      answerSpeak: { text: e.meaning, lang: 'ko' },
      learn: [{ lang: 'en', key: e.word }, { lang: 'ko', key: e.meaning }],
    };
  });

  return [...korean, ...english, ...mixed];
}
