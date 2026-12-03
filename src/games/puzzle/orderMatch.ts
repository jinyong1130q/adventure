/**
 * 순서 맞추기: 인정되는 여러 정답 순서 가운데, 놓인 카드와 앞부분이 가장 길게 일치하는 답을 고릅니다.
 * texts 의 null 은 아직 비어 있는 칸입니다.
 */
export function bestOrderMatch(accept: string[][], texts: (string | null)[]): { answer: string[]; prefix: number } {
  let best = accept[0] ?? [];
  let len = -1;
  for (const a of accept) {
    let n = 0;
    while (n < a.length && texts[n] != null && texts[n] === a[n]) n++;
    if (n > len) {
      len = n;
      best = a;
    }
  }
  return { answer: best, prefix: Math.max(0, len) };
}
