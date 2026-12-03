/**
 * 학습 콘텐츠는 모두 JSON 파일로 분리되어 있습니다.
 * 새 낱말·문장을 추가할 때는 JSON 만 고치면 되고 게임 코드는 바꾸지 않아도 됩니다.
 */
import jamoJson from './korean/jamo.json';
import koWordsJson from './korean/words.json';
import spellingJson from './korean/spelling.json';
import koSentencesJson from './korean/sentences.json';
import alphabetJson from './english/alphabet.json';
import enWordsJson from './english/words.json';
import enSentencesJson from './english/sentences.json';
import shopJson from './shop.json';
import type { Slot } from '../storage/schema';

export interface Jamo {
  char: string;
  name: string;
  example: string;
  emoji: string;
  basic: boolean;
}
export interface KoWord {
  word: string;
  emoji: string;
  group: string;
}
export interface SpellingItem {
  id: string;
  correct: string;
  wrong: string;
  sentence: string;
  explanation: string;
}
export interface KoSentence {
  id: string;
  words: string[];
  emoji?: string;
  accept?: string[][];
}
export interface Letter {
  upper: string;
  lower: string;
  word: string;
  meaning: string;
  emoji: string;
  note?: string;
}
export interface EnWord {
  word: string;
  meaning: string;
  emoji: string;
  group: string;
}
export interface EnSentence {
  id: string;
  words: string[];
  meaning: string;
  emoji?: string;
}
export interface ShopItem {
  id: string;
  slot: Slot;
  name: string;
  price: number;
}

export const consonants: Jamo[] = jamoJson.consonants;
export const vowels: Jamo[] = jamoJson.vowels;
export const koWords: KoWord[] = koWordsJson.items;
export const spellingItems: SpellingItem[] = spellingJson.items;
export const koSentences: KoSentence[] = koSentencesJson.items;
export const letters: Letter[] = alphabetJson.items;
export const enWords: EnWord[] = enWordsJson.items;
export const enSentences: EnSentence[] = enSentencesJson.items;
export const shopItems: ShopItem[] = shopJson.items as ShopItem[];
