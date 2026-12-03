import { useEffect, useRef, useState } from 'react';
import type { OrderQuestion } from '../types';
import type { BoardProps } from './types';
import { useDrag } from './useDrag';
import { bestOrderMatch } from './orderMatch';
import { audio } from '../../services/audio';
import { speak } from '../../services/speech';
import { SpeakButton } from '../../components/ui';
import { Emoji } from '../../components/Emoji';

function Card({ text, lang, disabled, glow, onTap, onDrop }: { text: string; lang: string; disabled: boolean; glow: boolean; onTap: () => void; onDrop: (d: string) => void }) {
  const { handlers, style, dragging } = useDrag({ disabled, onTap, onDrop });
  return (
    <button
      type="button"
      className={`word-card ${lang === 'en' ? 'is-en' : ''} ${dragging ? 'is-dragging' : ''} ${glow ? 'is-glow' : ''}`}
      style={style}
      disabled={disabled}
      aria-label={`카드 ${text}`}
      {...handlers}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap();
        }
      }}
    >
      {text}
    </button>
  );
}

export function OrderBoard({ question: q, mistakes, solved, onCorrect, onWrong }: BoardProps<OrderQuestion>) {
  const [slots, setSlots] = useState<(string | null)[]>(() => q.pieces.map(() => null)); // card id
  const [shake, setShake] = useState<number[]>([]);
  // 틀린 카드를 잠시 흔든 뒤 되돌리는 타이머. 문제가 바뀌거나 화면을 떠나면 취소합니다.
  const resetTimer = useRef<number | null>(null);
  const cancelReset = () => {
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    resetTimer.current = null;
  };

  useEffect(() => {
    setSlots(q.pieces.map(() => null));
    setShake([]);
    return cancelReset;
  }, [q.id, q.pieces]);

  const textOf = (id: string | null) => q.cards.find((c) => c.id === id)?.text ?? '';
  const bestMatch = (texts: (string | null)[]) => bestOrderMatch(q.accept.length ? q.accept : [q.pieces], texts);
  const busy = shake.length > 0; // 되돌리는 중에는 카드 조작을 잠시 막습니다

  const check = (next: (string | null)[]) => {
    if (next.some((s) => s === null)) return;
    const texts = next.map(textOf);
    if (q.accept.some((a) => a.length === texts.length && a.every((t, i) => t === texts[i]))) {
      onCorrect();
      return;
    }
    // 인정되는 순서 중 가장 많이 맞은 답 기준으로, 맞는 앞부분은 남기고 나머지는 되돌립니다.
    const { prefix } = bestMatch(texts);
    const wrongIdx = texts.map((_, i) => i).filter((i) => i >= prefix);
    setShake(wrongIdx);
    cancelReset();
    resetTimer.current = window.setTimeout(() => {
      resetTimer.current = null;
      setSlots((cur) => cur.map((s, i) => (i >= prefix ? null : s)));
      setShake([]);
    }, 700);
    onWrong(prefix > 0 ? `앞의 ${prefix}장은 맞았어요! 그다음 카드를 찾아봐요.` : q.lang === 'en' ? '첫 단어는 대문자로 시작해요.' : '누가(무엇이) 하는지부터 놓아 봐요.');
  };

  const placeInto = (cardId: string, idx: number) => {
    if (solved || busy) return;
    audio.play('pop');
    const next = slots.slice();
    const from = next.indexOf(cardId);
    const occupant = next[idx];
    if (from >= 0) next[from] = occupant; // 자리 바꾸기
    next[idx] = cardId;
    setSlots(next);
    check(next);
  };

  const tapCard = (cardId: string) => {
    const empty = slots.findIndex((s) => s === null);
    if (empty >= 0) placeInto(cardId, empty);
  };

  const removeFrom = (idx: number) => {
    if (solved || busy || !slots[idx]) return;
    audio.play('click');
    setSlots((cur) => cur.map((s, i) => (i === idx ? null : s)));
  };

  useEffect(() => {
    if (solved && q.speak) speak(q.speak.text, q.speak.lang);
  }, [solved, q.speak]);

  const used = new Set(slots.filter(Boolean) as string[]);
  const nextEmpty = slots.findIndex((s) => s === null);
  // 힌트로 반짝일 카드: 지금까지 놓은 카드와 이어지는 인정 답의 다음 낱말
  const glowText = mistakes >= 2 && nextEmpty >= 0 ? bestMatch(slots.slice(0, nextEmpty).map((s) => (s ? textOf(s) : null))).answer[nextEmpty] ?? null : null;
  let glowGiven = false;
  const isAlphabet = q.id.startsWith('e-puzzle');

  return (
    <div className={`order ${isAlphabet ? 'order--alphabet' : ''}`}>
      <div className="order__context">
        {q.emoji && <Emoji char={q.emoji} className="order__emoji" />}
        {q.meaning && <div className="order__meaning">뜻: {q.meaning}</div>}
        {isAlphabet && <div className="order__meaning">ABC 순서대로 놓아요: {q.pieces[0]}부터 시작!</div>}
      </div>

      {solved ? (
        <div className="order__done" aria-live="polite">
          <div className={`order__sentence ${q.lang === 'en' ? 'is-en' : ''}`}>{q.pieces.join(q.joiner)}</div>
          {q.speak && <SpeakButton text={q.speak.text} lang={q.speak.lang} label="문장 듣기" />}
        </div>
      ) : (
        <div className="order__slots">
          {slots.map((cid, i) => (
            <button
              type="button"
              key={i}
              data-drop={`slot-${i}`}
              className={`order-slot ${cid ? 'is-filled' : ''} ${shake.includes(i) ? 'is-shake' : ''} ${i === nextEmpty ? 'is-next' : ''}`}
              onClick={() => removeFrom(i)}
              aria-label={`${i + 1}번째 자리${cid ? `: ${textOf(cid)} (누르면 빼기)` : ' (비어 있음)'}`}
            >
              {cid ? <span className={`order-slot__text ${q.lang === 'en' ? 'is-en' : ''}`}>{textOf(cid)}</span> : <span className="order-slot__num">{i + 1}</span>}
            </button>
          ))}
        </div>
      )}

      {!solved && (
        <div className="order__tray" aria-label="카드">
          {q.cards.map((c) => {
            const glow = !used.has(c.id) && !glowGiven && glowText === c.text;
            if (glow) glowGiven = true;
            return (
              <Card
                key={c.id}
                text={c.text}
                lang={q.lang}
                disabled={used.has(c.id)}
                glow={glow}
                onTap={() => tapCard(c.id)}
                onDrop={(d) => {
                  const idx = Number(d.replace('slot-', ''));
                  if (!Number.isNaN(idx)) placeInto(c.id, idx);
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
