import type { Lang } from '../services/speech';
import type { AgeMode, CharacterId, Difficulty } from '../storage/schema';
import type { Rng } from '../utils/random';

export type Land = 'korean' | 'english';

export interface Speakable {
  text: string;
  lang: Lang;
}

export interface LearnKey {
  lang: 'ko' | 'en';
  key: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  emoji?: string;
  lang?: Lang;
}

export interface ChoiceQuestion {
  kind: 'choice';
  id: string;
  prompt: string;
  promptSpeak?: Speakable;
  visual: {
    emoji?: string;
    big?: string;
    bigLang?: Lang;
    /** 낱말 완성용 글자 칸. null 은 빈칸 */
    tiles?: (string | null)[];
    sub?: string;
  };
  options: ChoiceOption[];
  answerId: string;
  optionStyle: 'glyph' | 'word' | 'sentence';
  explanation?: string;
  answerSpeak?: Speakable;
  learn: LearnKey[];
}

export interface AssembleQuestion {
  kind: 'assemble';
  id: string;
  prompt: string;
  target: string;
  parts: string[]; // [초성, 중성, (종성)]
  blocks: { id: string; char: string }[];
  word?: string;
  emoji?: string;
  learn: LearnKey[];
}

export interface OrderQuestion {
  kind: 'order';
  id: string;
  prompt: string;
  pieces: string[];
  accept: string[][];
  cards: { id: string; text: string }[];
  joiner: string;
  emoji?: string;
  meaning?: string;
  lang: Lang;
  speak?: Speakable;
  learn: LearnKey[];
}

export interface MatchPair {
  id: string;
  emoji: string;
  left: string; // 그림 대신 보여 줄 글자(어려움 모드)
  label: string;
  speak?: Speakable;
}

export interface MatchQuestion {
  kind: 'match';
  id: string;
  prompt: string;
  pairs: MatchPair[];
  leftMode: 'picture' | 'text';
  labelLang: Lang;
  learn: LearnKey[];
}

export type Question = ChoiceQuestion | AssembleQuestion | OrderQuestion | MatchQuestion;

export interface GenerateOptions {
  difficulty: Difficulty;
  rng: Rng;
  count: number;
  /** 최근에 나온 문제 키 (중복 출제 줄이기) */
  recent: string[];
}

export interface GameDef {
  id: string;
  land: Land;
  age: AgeMode;
  title: string;
  short: string;
  icon: string;
  guide: CharacterId;
  kind: Question['kind'];
  length: number;
  generate(opts: GenerateOptions): Question[];
}
