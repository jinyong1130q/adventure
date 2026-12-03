import { useEffect, useState } from 'react';
import type { AssembleQuestion } from '../types';
import type { BoardProps } from './types';
import { useDrag } from './useDrag';
import { compose, CHO, JUNG, vowelLayout } from '../../utils/hangul';
import { audio } from '../../services/audio';
import { speak } from '../../services/speech';
import { josa } from '../../utils/josa';
import { Emoji } from '../../components/Emoji';

const SLOT_NAMES = ['첫소리 자음', '모음', '받침'];

function isVowel(c: string) {
  return JUNG.includes(c);
}

function Block({ id, char, disabled, glow, onTap, onDrop }: { id: string; char: string; disabled: boolean; glow: boolean; onTap: () => void; onDrop: (slot: string) => void }) {
  const { handlers, style, dragging } = useDrag({ disabled, onTap, onDrop });
  return (
    <button
      type="button"
      className={`jamo-block ${isVowel(char) ? 'jamo-block--vowel' : 'jamo-block--cons'} ${dragging ? 'is-dragging' : ''} ${glow ? 'is-glow' : ''}`}
      style={style}
      disabled={disabled}
      aria-label={`${char} 블록 (${isVowel(char) ? '모음' : '자음'})`}
      data-block={id}
      {...handlers}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap();
        }
      }}
    >
      <span>{char}</span>
      <small>{isVowel(char) ? '모음' : '자음'}</small>
    </button>
  );
}

export function AssembleBoard({ question: q, mistakes, solved, onCorrect, onWrong }: BoardProps<AssembleQuestion>) {
  const [slots, setSlots] = useState<(string | null)[]>(() => q.parts.map(() => null)); // 블록 id
  const [shake, setShake] = useState<number[]>([]);

  useEffect(() => {
    setSlots(q.parts.map(() => null));
    setShake([]);
  }, [q.id, q.parts]);

  const charOf = (blockId: string | null) => q.blocks.find((b) => b.id === blockId)?.char ?? '';

  const check = (next: (string | null)[]) => {
    if (next.some((s) => s === null)) return;
    const chars = next.map(charOf);
    const made = compose(chars[0], chars[1], chars[2] ?? '');
    if (made === q.target) {
      onCorrect();
      return;
    }
    // 틀린 자리 찾기
    const wrongIdx = chars.map((c, i) => (c === q.parts[i] ? -1 : i)).filter((i) => i >= 0);
    setShake(wrongIdx);
    let hint = '괜찮아요! 다시 맞춰 볼까요?';
    if (!CHO.includes(chars[0])) hint = '첫소리 자리에는 자음(ㄱ, ㄴ, ㄷ…)이 들어가요.';
    else if (!isVowel(chars[1])) hint = '가운데 자리에는 모음(ㅏ, ㅗ, ㅜ…)이 들어가요.';
    else if (made) hint = `만든 글자는 ${josa(`‘${made}’`, '이에요/예요')}. ${josa(`‘${q.target}’`, '을/를')} 만들어 볼까요?`;
    window.setTimeout(() => {
      setSlots((cur) => cur.map((s, i) => (wrongIdx.includes(i) ? null : s)));
      setShake([]);
    }, 650);
    onWrong(hint);
  };

  const placeInto = (blockId: string, slotIdx: number) => {
    if (solved) return;
    audio.play('pop');
    const next = slots.map((s) => (s === blockId ? null : s));
    next[slotIdx] = blockId;
    setSlots(next);
    check(next);
  };

  const tapBlock = (blockId: string) => {
    const empty = slots.findIndex((s) => s === null);
    if (empty >= 0) placeInto(blockId, empty);
  };

  const removeFrom = (slotIdx: number) => {
    if (solved || !slots[slotIdx]) return;
    audio.play('click');
    setSlots((cur) => cur.map((s, i) => (i === slotIdx ? null : s)));
  };

  const used = new Set(slots.filter(Boolean) as string[]);
  const nextEmpty = slots.findIndex((s) => s === null);
  const glowChar = mistakes >= 2 && nextEmpty >= 0 ? q.parts[nextEmpty] : null;
  const layout = vowelLayout(q.parts[1]);
  const preview = (() => {
    const chars = slots.map(charOf);
    if (!chars[0] || !chars[1]) return '';
    return compose(chars[0], chars[1], chars[2] ?? '') ?? compose(chars[0], chars[1]) ?? '';
  })();

  useEffect(() => {
    if (solved) speak(q.target, 'ko');
  }, [solved, q.target]);

  return (
    <div className="assemble">
      <div className="assemble__goal">
        {q.emoji && <Emoji char={q.emoji} className="assemble__emoji" />}
        <div>
          <div className="assemble__word" aria-label={`낱말 ${q.word}`}>
            {Array.from(q.word ?? q.target).map((ch, i) => (
              <span key={i} className={ch === q.target ? 'is-target' : ''}>
                {ch}
              </span>
            ))}
          </div>
          <div className="assemble__goal-label">
            만들 글자: <b>{q.target}</b>
          </div>
        </div>
      </div>

      <div className={`assemble__frame assemble__frame--${layout} ${q.parts.length > 2 ? 'has-final' : ''} ${solved ? 'is-solved' : ''}`}>
        {solved ? (
          <div className="assemble__result" aria-live="polite">
            {q.target}
          </div>
        ) : (
          q.parts.map((_, i) => {
            const bid = slots[i];
            return (
              <button
                type="button"
                key={i}
                className={`slot slot--${i} ${bid ? 'is-filled' : ''} ${shake.includes(i) ? 'is-shake' : ''} ${i === nextEmpty ? 'is-next' : ''}`}
                data-drop={`slot-${i}`}
                onClick={() => removeFrom(i)}
                aria-label={`${SLOT_NAMES[i]} 자리${bid ? `: ${charOf(bid)} (누르면 빼기)` : ' (비어 있음)'}`}
              >
                {bid ? <span className="slot__char">{charOf(bid)}</span> : <span className="slot__hint">{SLOT_NAMES[i]}</span>}
              </button>
            );
          })
        )}
      </div>
      {!solved && preview && <div className="assemble__preview">지금 모양: {preview}</div>}

      <div className="assemble__tray" aria-label="글자 블록">
        {q.blocks.map((b) => (
          <Block
            key={b.id}
            id={b.id}
            char={b.char}
            disabled={solved || used.has(b.id)}
            glow={!used.has(b.id) && glowChar === b.char}
            onTap={() => tapBlock(b.id)}
            onDrop={(drop) => {
              const idx = Number(drop.replace('slot-', ''));
              if (!Number.isNaN(idx)) placeInto(b.id, idx);
            }}
          />
        ))}
      </div>
    </div>
  );
}
