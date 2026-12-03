import type { GameDef, Question } from './types';
import { genAssemble, genConsonant, genKoComplete, genKoMatch, genKoSentence, genSpelling, genVowel } from './korean/generators';
import { genAlphabet, genAlphabetPuzzle, genEnComplete, genEnMatch, genEnSentence, genEnWord } from './english/generators';
import type { Difficulty } from '../storage/schema';
import { mathRng, type Rng } from '../utils/random';

export const GAMES: GameDef[] = [
  // 한글 나라 - 유치원
  { id: 'k-consonant', land: 'korean', age: 'kinder', title: '자음 친구 찾기', short: '그림의 첫소리 자음을 찾아요', icon: 'ㄱ', guide: 'tori', kind: 'choice', length: 8, generate: genConsonant },
  { id: 'k-vowel', land: 'korean', age: 'kinder', title: '모음 놀이터', short: '모음을 찾고 자음과 합쳐요', icon: 'ㅏ', guide: 'lulu', kind: 'choice', length: 8, generate: genVowel },
  { id: 'k-assemble', land: 'korean', age: 'kinder', title: '글자 조립소', short: '블록을 끌어 글자를 만들어요', icon: '가', guide: 'mongi', kind: 'assemble', length: 6, generate: genAssemble },
  { id: 'k-match', land: 'korean', age: 'kinder', title: '그림 낱말 짝꿍', short: '그림과 낱말을 이어요', icon: '🍎', guide: 'tori', kind: 'match', length: 4, generate: genKoMatch },
  // 한글 나라 - 초등
  { id: 'k-complete', land: 'korean', age: 'elem', title: '낱말 완성하기', short: '빈칸 글자를 채워요', icon: '고□', guide: 'lulu', kind: 'choice', length: 8, generate: genKoComplete },
  { id: 'k-spelling', land: 'korean', age: 'elem', title: '맞춤법 탐험', short: '바른 말을 골라요', icon: '✔', guide: 'mongi', kind: 'choice', length: 8, generate: genSpelling },
  { id: 'k-sentence', land: 'korean', age: 'elem', title: '문장 만들기', short: '낱말 카드로 문장을 만들어요', icon: '📝', guide: 'tori', kind: 'order', length: 5, generate: genKoSentence },
  // 영어 나라 - 유치원
  { id: 'e-alphabet', land: 'english', age: 'kinder', title: '알파벳 찾기', short: '대문자·소문자 친구를 찾아요', icon: 'Aa', guide: 'piko', kind: 'choice', length: 8, generate: genAlphabet },
  { id: 'e-puzzle', land: 'english', age: 'kinder', title: '알파벳 퍼즐', short: '알파벳을 순서대로 놓아요', icon: 'ABC', guide: 'mongi', kind: 'order', length: 5, generate: genAlphabetPuzzle },
  { id: 'e-picture', land: 'english', age: 'kinder', title: '그림 영어 단어', short: '그림과 영어 단어를 이어요', icon: '🐱', guide: 'piko', kind: 'match', length: 4, generate: genEnMatch },
  // 영어 나라 - 초등
  { id: 'e-complete', land: 'english', age: 'elem', title: '영어 단어 완성', short: '빠진 알파벳을 채워요', icon: 'c_t', guide: 'piko', kind: 'choice', length: 8, generate: genEnComplete },
  { id: 'e-word', land: 'english', age: 'elem', title: '영어 단어 맞히기', short: '그림에 맞는 단어를 골라요', icon: '🍌', guide: 'lulu', kind: 'choice', length: 8, generate: genEnWord },
  { id: 'e-sentence', land: 'english', age: 'elem', title: '영어 문장 만들기', short: '단어 카드로 문장을 만들어요', icon: '💬', guide: 'piko', kind: 'order', length: 5, generate: genEnSentence },
];

export function getGame(id: string): GameDef | undefined {
  return GAMES.find((g) => g.id === id);
}

/** 같은 실행 중에 최근 나온 문제를 기억해서 연달아 같은 문제가 나오지 않게 합니다. */
const recentByGame = new Map<string, string[]>();

export function createSession(game: GameDef, difficulty: Difficulty, rng: Rng = mathRng): Question[] {
  const recent = recentByGame.get(game.id) ?? [];
  const questions = game.generate({ difficulty, rng, count: game.length, recent });
  const keys = questions.map((q) => q.id);
  recentByGame.set(game.id, [...recent, ...keys].slice(-40));
  return questions;
}
