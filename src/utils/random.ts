/** 시드 기반 난수 (mulberry32). 같은 시드는 언제나 같은 순서를 만듭니다. */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const mathRng: Rng = () => Math.random();

export function randInt(rng: Rng, max: number): number {
  return Math.floor(rng() * max);
}

export function shuffle<T>(rng: Rng, list: readonly T[]): T[] {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pick<T>(rng: Rng, list: readonly T[]): T {
  return list[randInt(rng, list.length)];
}

/** list 에서 서로 다른 n 개를 뽑습니다. exclude 에 든 값은 제외합니다. */
export function sample<T>(rng: Rng, list: readonly T[], n: number, exclude: readonly T[] = []): T[] {
  const pool = list.filter((x) => !exclude.includes(x));
  return shuffle(rng, pool).slice(0, Math.min(n, pool.length));
}

/**
 * 최근에 나온 항목을 피해서 n 개를 뽑습니다. 남은 항목이 모자라면 최근 항목도 다시 씁니다.
 */
export function sampleAvoiding<T>(rng: Rng, list: readonly T[], n: number, recent: readonly T[]): T[] {
  const fresh = shuffle(rng, list.filter((x) => !recent.includes(x)));
  if (fresh.length >= n) return fresh.slice(0, n);
  const reused = shuffle(rng, list.filter((x) => recent.includes(x)));
  return fresh.concat(reused).slice(0, n);
}
