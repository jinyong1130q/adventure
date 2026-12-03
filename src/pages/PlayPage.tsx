import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGame, createSession } from '../games/registry';
import { createDailyChallenge } from '../games/daily';
import type { LearnKey, Question } from '../games/types';
import type { Difficulty } from '../storage/schema';
import { ChoiceBoard } from '../games/puzzle/ChoiceBoard';
import { AssembleBoard } from '../games/puzzle/AssembleBoard';
import { OrderBoard } from '../games/puzzle/OrderBoard';
import { MatchBoard } from '../games/puzzle/MatchBoard';
import { Character, CHARACTER_INFO, type Expression } from '../characters/Character';
import { IconPause, IconStar, IconCheck } from '../components/Icons';
import { BackButton, Modal } from '../components/ui';
import { audio } from '../services/audio';
import { speak, stopSpeaking } from '../services/speech';
import { useStore } from '../hooks/useStore';
import type { SessionOutcome, SessionResult } from '../services/progress';
import { todayKey } from '../utils/date';
import { josa } from '../utils/josa';

export interface FinishPayload {
  result: SessionResult;
  outcome: SessionOutcome;
}

interface Props {
  gameId: string; // 'daily' 이면 오늘의 도전
  difficulty: Difficulty;
  onExit(): void;
  onFinish(p: FinishPayload): void;
}

type Mark = 'first' | 'later' | 'reveal';

const DIFF_LABEL: Record<Difficulty, string> = { easy: '쉬움', normal: '보통', hard: '어려움' };

function defaultHint(q: Question, mistakes: number): string {
  if (mistakes >= 3) return '반짝이는 것을 눌러 보세요!';
  if (mistakes === 2) {
    if (q.kind === 'choice') return '틀린 답 몇 개를 치웠어요. 남은 것 중에서 골라요!';
    return '반짝이는 것을 살펴보세요!';
  }
  const id = q.id;
  if (id.startsWith('k-consonant')) return '괜찮아요! 낱말의 첫소리를 천천히 읽어 봐요.';
  if (id.startsWith('k-vowel')) return '괜찮아요! 모음의 짧은 막대가 어느 쪽에 있는지 봐요.';
  if (id.startsWith('k-complete')) return '괜찮아요! 그림을 보고 낱말을 소리 내어 읽어 봐요.';
  if (id.startsWith('k-spelling')) return '괜찮아요! 다시 골라 볼까요?';
  if (id.startsWith('e-alphabet')) return '괜찮아요! 글자 모양을 잘 비교해 봐요.';
  if (id.startsWith('e-complete')) return '괜찮아요! 단어를 소리 내어 읽어 봐요.';
  if (id.startsWith('e-word')) return '괜찮아요! 그림을 다시 잘 봐요.';
  return '괜찮아요! 다시 해 볼까요?';
}

function answerLabel(q: Question): string {
  if (q.kind === 'choice') return q.options.find((o) => o.id === q.answerId)?.label ?? '';
  if (q.kind === 'assemble') return q.target;
  if (q.kind === 'order') return q.pieces.join(q.joiner);
  return '';
}

function Burst({ seed }: { seed: number }) {
  const parts = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 12 + (seed % 7) * 0.1;
        const dist = 140 + ((i * 37 + seed) % 90);
        return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, d: (i % 4) * 0.04, s: 0.6 + ((i * 13) % 5) / 8 };
      }),
    [seed],
  );
  return (
    <div className="burst" aria-hidden="true">
      {parts.map((p, i) => (
        <span key={i} className="burst__star" style={{ ['--x' as string]: `${p.x}px`, ['--y' as string]: `${p.y}px`, animationDelay: `${p.d}s`, ['--s' as string]: p.s }}>
          <IconStar />
        </span>
      ))}
    </div>
  );
}

export function PlayPage({ gameId, difficulty, onExit, onFinish }: Props) {
  const { save, recordSession } = useStore();
  const isDaily = gameId === 'daily';
  const game = isDaily ? undefined : getGame(gameId);
  const age = save.ageMode ?? 'kinder';
  const recentDaily = useMemo(() => save.daily.history.slice(-14).flatMap((h) => h.ids), []); // eslint-disable-line react-hooks/exhaustive-deps

  const makeQuestions = useCallback((): Question[] => {
    if (isDaily) return createDailyChallenge(todayKey(), age, recentDaily);
    return game ? createSession(game, difficulty) : [];
  }, [isDaily, age, recentDaily, game, difficulty]);

  const [questions, setQuestions] = useState<Question[]>(makeQuestions);
  const [idx, setIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [solved, setSolved] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [stars, setStars] = useState(0);
  const [learned, setLearned] = useState<LearnKey[]>([]);
  const [message, setMessage] = useState<{ text: string; tone: 'ask' | 'good' | 'hint' | 'reveal'; extra?: string }>({ text: '', tone: 'ask' });
  const [expr, setExpr] = useState<Expression>('smile');
  const [anim, setAnim] = useState<'idle' | 'jump' | 'shake'>('idle');
  const [burst, setBurst] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gained, setGained] = useState<string | null>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const finished = useRef(false);

  const q = questions[idx];
  const guide = isDaily ? save.character.selected : game?.guide ?? 'tori';

  // 문제가 바뀌면 안내
  useEffect(() => {
    if (!q) return;
    setMessage({ text: q.prompt, tone: 'ask' });
    setExpr('smile');
    setAnim('idle');
    if (q.kind === 'choice' && q.promptSpeak) {
      const t = window.setTimeout(() => speak(q.promptSpeak!.text, q.promptSpeak!.lang), 350);
      return () => window.clearTimeout(t);
    }
  }, [q]);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (solved) window.setTimeout(() => nextBtn.current?.focus(), 50);
  }, [solved]);

  const bump = (a: 'jump' | 'shake') => {
    setAnim('idle');
    requestAnimationFrame(() => setAnim(a));
  };

  const onCorrect = () => {
    if (solved || !q) return;
    setSolved(true);
    const first = mistakes === 0;
    let pts = 5;
    let comboText = '';
    if (first) {
      const nextCombo = combo + 1;
      const bonus = Math.min(nextCombo - 1, 5) * 2;
      pts = 10 + bonus;
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setStars((s) => s + 1);
      if (bonus > 0) comboText = `${nextCombo}번 연속 정답! 보너스 +${bonus}점`;
      setGained(`+${pts}점  ★+1`);
    } else {
      setCombo(0);
      setGained(`+${pts}점`);
    }
    setScore((s) => s + pts);
    setMarks((m) => [...m, first ? 'first' : 'later']);
    setLearned((l) => [...l, ...q.learn]);
    audio.play('correct');
    if (first) window.setTimeout(() => audio.play('star'), 260);
    setBurst((b) => b + 1);
    setExpr(first ? 'happy' : 'wow');
    bump('jump');
    const praise = first ? ['정답이에요! 최고예요!', '딩동댕! 잘했어요!', '우와, 정답이에요!', '멋져요! 정답!'][Math.floor(Math.random() * 4)] : '잘 찾았어요! 정답이에요.';
    const explanation = q.kind === 'choice' ? q.explanation : undefined;
    setMessage({ text: comboText ? `${praise} ${comboText}` : praise, tone: 'good', extra: explanation });
    if (q.kind === 'choice' && q.answerSpeak) window.setTimeout(() => speak(q.answerSpeak!.text, q.answerSpeak!.lang), 450);
  };

  const onWrong = (hint?: string) => {
    if (solved || !q) return;
    const m = mistakes + 1;
    setMistakes(m);
    setCombo(0);
    audio.play('wrong');
    setExpr('think');
    bump('shake');
    setMessage({ text: m >= 2 && q.kind === 'choice' ? defaultHint(q, m) : hint ?? defaultHint(q, m), tone: 'hint' });
  };

  const onReveal = () => {
    if (solved || !q) return;
    setSolved(true);
    setCombo(0);
    setMarks((mk) => [...mk, 'reveal']);
    audio.play('wrong');
    setExpr('smile');
    const label = answerLabel(q);
    setMessage({
      text: `정답은 ${josa(`‘${label}’`, '이에요/예요')}. 다음에는 꼭 맞힐 수 있어요!`,
      tone: 'reveal',
      extra: q.kind === 'choice' ? q.explanation : undefined,
    });
    if (q.kind === 'choice' && q.answerSpeak) window.setTimeout(() => speak(q.answerSpeak!.text, q.answerSpeak!.lang), 400);
  };

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    const correct = marks.filter((m) => m === 'first').length;
    const result: SessionResult = {
      gameId: isDaily ? 'daily' : gameId,
      difficulty,
      score,
      correct,
      total: questions.length,
      starsFromAnswers: stars,
      learned,
      daily: isDaily,
      dailyIds: isDaily ? questions.map((x) => x.id) : undefined,
      maxCombo,
    };
    const outcome = recordSession(result);
    audio.play('complete');
    onFinish({ result, outcome });
  };

  const next = () => {
    audio.play('click');
    stopSpeaking();
    setGained(null);
    if (idx + 1 >= questions.length) {
      finish();
      return;
    }
    setIdx((i) => i + 1);
    setMistakes(0);
    setSolved(false);
  };

  const restart = () => {
    setQuestions(makeQuestions());
    setIdx(0);
    setMistakes(0);
    setSolved(false);
    setMarks([]);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setStars(0);
    setLearned([]);
    setGained(null);
    setPaused(false);
  };

  // Esc = 일시정지, Enter = 다음
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!q) {
    return (
      <div className="screen play">
        <p style={{ margin: 'auto' }}>문제를 만들 수 없어요.</p>
      </div>
    );
  }

  const boardProps = { mistakes, solved, onCorrect, onWrong, onReveal };
  const title = isDaily ? '오늘의 도전' : game?.title ?? '';
  const land = isDaily ? 'daily' : game?.land;

  return (
    <div className={`screen play play--${land}`}>
      <header className="play__hud">
        <BackButton onClick={() => setPaused(true)} label="멈춤" />
        <div className="play__title">
          <h1>{title}</h1>
          <span className="play__level">{isDaily ? '한글 3 · 영어 3 · 종합 2' : DIFF_LABEL[difficulty]}</span>
        </div>
        <ol className="trail" aria-label={`${questions.length}문제 중 ${idx + 1}번째`}>
          {questions.map((_, i) => {
            const mk = marks[i];
            return (
              <li key={i} className={`trail__dot ${i === idx ? 'is-current' : ''} ${mk ? `is-${mk}` : ''}`}>
                {mk === 'first' ? <IconStar /> : mk ? <IconCheck /> : <span>{i + 1}</span>}
              </li>
            );
          })}
        </ol>
        <div className="play__score" aria-label={`점수 ${score}점`}>
          <small>점수</small>
          <b>{score}</b>
        </div>
        <button className="icon-btn" onClick={() => setPaused(true)} aria-label="일시정지">
          <IconPause />
        </button>
      </header>

      <main className="play__stage" key={q.id}>
        {q.kind === 'choice' && <ChoiceBoard question={q} {...boardProps} />}
        {q.kind === 'assemble' && <AssembleBoard question={q} {...boardProps} />}
        {q.kind === 'order' && <OrderBoard question={q} {...boardProps} />}
        {q.kind === 'match' && <MatchBoard question={q} {...boardProps} />}
        {burst > 0 && solved && <Burst seed={burst} key={burst} />}
        {gained && <div className="gained" key={`g${burst}`}>{gained}</div>}
      </main>

      <footer className={`play__guide tone-${message.tone}`}>
        <Character id={guide} expression={expr} animate={anim} size={130} />
        <div className="bubble play__bubble" aria-live="polite">
          <span className="play__bubble-name">{CHARACTER_INFO[guide].name}</span>
          <p>
            {message.tone === 'good' && <IconCheck className="inline-icon" />}
            {message.text}
          </p>
          {message.extra && <p className="play__explain">{message.extra}</p>}
        </div>
        {solved && (
          <button ref={nextBtn} className="btn btn--go btn--big play__next" onClick={next}>
            {idx + 1 >= questions.length ? '결과 보기' : '다음 문제'}
          </button>
        )}
      </footer>

      {paused && (
        <Modal onClose={() => setPaused(false)} labelledBy="pause-title">
          <Character id={guide} expression="smile" size={120} animate="idle" className="modal__char" />
          <h2 id="pause-title">잠깐 쉬어요</h2>
          <p>
            지금까지 {marks.length}문제를 풀었어요. 점수 {score}점!
          </p>
          <div className="modal__actions modal__actions--column">
            <button className="btn btn--go btn--big" onClick={() => setPaused(false)} autoFocus>
              계속하기
            </button>
            <button className="btn" onClick={restart}>
              처음부터 다시
            </button>
            <button className="btn btn--soft" onClick={onExit}>
              게임 그만하기
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
