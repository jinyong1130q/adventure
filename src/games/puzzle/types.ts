export interface BoardProps<Q> {
  question: Q;
  /** 이 문제에서 틀린 횟수 (힌트 단계) */
  mistakes: number;
  solved: boolean;
  onCorrect(): void;
  onWrong(hint?: string): void;
  /** 정답을 보여 주고 넘어감 (첫 시도 정답 아님) */
  onReveal(): void;
}
