/**
 * 한글 음절 조합/분해 유틸리티 (유니코드 표준 공식 사용)
 * 음절 = 0xAC00 + (초성 * 21 + 중성) * 28 + 종성
 */
export const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
export const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

const BASE = 0xac00;
const LAST = 0xd7a3;

export interface Syllable {
  cho: string;
  jung: string;
  jong: string;
}

export function isHangulSyllable(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return code >= BASE && code <= LAST;
}

export function decompose(ch: string): Syllable | null {
  if (!isHangulSyllable(ch)) return null;
  const offset = ch.charCodeAt(0) - BASE;
  const cho = Math.floor(offset / (21 * 28));
  const jung = Math.floor((offset % (21 * 28)) / 28);
  const jong = offset % 28;
  return { cho: CHO[cho], jung: JUNG[jung], jong: JONG[jong] };
}

export function compose(cho: string, jung: string, jong = ''): string | null {
  const c = CHO.indexOf(cho);
  const j = JUNG.indexOf(jung);
  const t = JONG.indexOf(jong);
  if (c < 0 || j < 0 || t < 0) return null;
  return String.fromCharCode(BASE + (c * 21 + j) * 28 + t);
}

/** 단어의 첫 글자 초성 */
export function firstConsonant(word: string): string | null {
  const s = decompose(word[0]);
  return s ? s.cho : null;
}

export function hasBatchim(ch: string): boolean {
  const s = decompose(ch);
  return !!s && s.jong !== '';
}

/** 받침이 단일 자음(겹받침 아님)인지 */
export function hasSimpleBatchim(ch: string): boolean {
  const s = decompose(ch);
  return !!s && s.jong !== '' && CHO.includes(s.jong);
}

/** 모음이 세로형(ㅏㅓㅣ 계열: 자음 오른쪽)인지, 가로형(ㅗㅜㅡ 계열: 자음 아래)인지 */
export function vowelLayout(jung: string): 'side' | 'below' | 'mixed' {
  if (['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ'].includes(jung)) return 'below';
  if (['ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'].includes(jung)) return 'mixed';
  return 'side';
}
