import { decompose } from './hangul';

/** 마지막 글자의 받침 여부 (한글이 아니면 괄호·문장부호를 건너뛰고 판단) */
function lastBatchim(word: string): { has: boolean; isRieul: boolean } | null {
  const clean = word.replace(/[\s'’‘"“”.,!?)\]]+$/g, '');
  const last = clean[clean.length - 1];
  if (!last) return null;
  const d = decompose(last);
  if (d) return { has: d.jong !== '', isRieul: d.jong === 'ㄹ' };
  // 한글 자모 하나(예: ㄱ)는 이름(기역)으로 읽으므로 이름의 받침을 따릅니다.
  const jamoNames: Record<string, string> = {
    ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷', ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓',
    ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗', ㄲ: '쌍기역', ㄸ: '쌍디귿', ㅃ: '쌍비읍', ㅆ: '쌍시옷', ㅉ: '쌍지읒',
  };
  if (jamoNames[last]) return lastBatchim(jamoNames[last]);
  if (/[ㅏ-ㅣ]/.test(last)) return { has: false, isRieul: false };
  if (/[0-9]/.test(last)) return { has: '0136789'.includes(last), isRieul: '178'.includes(last) };
  return null;
}

type Pair = '은/는' | '이/가' | '을/를' | '과/와' | '이에요/예요' | '이라는/라는' | '으로/로' | '이/';

/** josa('사과', '을/를') → '사과를' */
export function josa(word: string, pair: Pair): string {
  const [withB, withoutB] = pair.split('/');
  const info = lastBatchim(word);
  if (!info) return `${word}${withB}(${withoutB})`.replace('()', '');
  if (pair === '으로/로') return word + (info.has && !info.isRieul ? withB : withoutB);
  return word + (info.has ? withB : withoutB);
}
