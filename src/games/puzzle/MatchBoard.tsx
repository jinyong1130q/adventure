import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MatchQuestion } from '../types';
import type { BoardProps } from './types';
import { shuffle, mathRng } from '../../utils/random';
import { audio } from '../../services/audio';
import { speak } from '../../services/speech';
import { IconCheck } from '../../components/Icons';
import { Emoji } from '../../components/Emoji';

const PAIR_COLORS = ['#FF9EC7', '#6CC3EE', '#FFD23F', '#7CCB7A', '#C9B8F2'];

interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

export function MatchBoard({ question: q, mistakes, solved, onCorrect, onWrong }: BoardProps<MatchQuestion>) {
  const rightOrder = useMemo(() => shuffle(mathRng, q.pairs.map((p) => p.id)), [q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [matched, setMatched] = useState<string[]>([]);
  const [sel, setSel] = useState<{ side: 'L' | 'R'; id: string } | null>(null);
  const [shake, setShake] = useState<string[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMatched([]);
    setSel(null);
    setShake([]);
  }, [q.id]);

  const layout = () => {
    const board = boardRef.current;
    if (!board) return;
    const b = board.getBoundingClientRect();
    const next: Line[] = matched.map((id) => {
      const l = board.querySelector(`[data-left="${CSS.escape(id)}"]`)?.getBoundingClientRect();
      const r = board.querySelector(`[data-right="${CSS.escape(id)}"]`)?.getBoundingClientRect();
      const idx = q.pairs.findIndex((p) => p.id === id);
      if (!l || !r) return { x1: 0, y1: 0, x2: 0, y2: 0, color: '' };
      return { x1: l.right - b.left, y1: l.top + l.height / 2 - b.top, x2: r.left - b.left, y2: r.top + r.height / 2 - b.top, color: PAIR_COLORS[idx % PAIR_COLORS.length] };
    });
    setLines(next);
  };

  useLayoutEffect(layout, [matched, q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });

  const tryPair = (leftId: string, rightId: string) => {
    if (leftId === rightId) {
      audio.play('pop');
      const pair = q.pairs.find((p) => p.id === leftId);
      if (pair?.speak) speak(pair.speak.text, pair.speak.lang);
      const next = [...matched, leftId];
      setMatched(next);
      setSel(null);
      if (next.length === q.pairs.length) window.setTimeout(onCorrect, 350);
    } else {
      setShake([`L:${leftId}`, `R:${rightId}`]);
      setSel(null);
      window.setTimeout(() => setShake([]), 600);
      onWrong('짝이 아니에요. 그림을 다시 잘 보고 이어 볼까요?');
    }
  };

  const tap = (side: 'L' | 'R', id: string) => {
    if (solved || matched.includes(id)) return;
    audio.play('click');
    if (side === 'R') {
      const pair = q.pairs.find((p) => p.id === id);
      if (pair?.speak) speak(pair.speak.text, pair.speak.lang);
    }
    if (!sel || sel.side === side) {
      setSel({ side, id });
      return;
    }
    if (side === 'L') tryPair(id, sel.id);
    else tryPair(sel.id, id);
  };

  // 힌트: 두 번 이상 틀리면 선택한 것의 짝을 반짝이게
  const hintTarget = mistakes >= 2 && !solved ? (sel ? `${sel.side === 'L' ? 'R' : 'L'}:${sel.id}` : `L:${q.pairs.find((p) => !matched.includes(p.id))?.id}`) : '';

  return (
    <div className="match" ref={boardRef}>
      <svg className="match__lines" aria-hidden="true">
        {lines.map((l, i) => (
          <path key={i} d={`M${l.x1} ${l.y1} C${(l.x1 + l.x2) / 2} ${l.y1} ${(l.x1 + l.x2) / 2} ${l.y2} ${l.x2} ${l.y2}`} stroke={l.color} strokeWidth={8} fill="none" strokeLinecap="round" />
        ))}
      </svg>
      <div className="match__col match__col--left" role="group" aria-label={q.leftMode === 'picture' ? '그림' : '뜻'}>
        {q.pairs.map((p, i) => {
          const done = matched.includes(p.id);
          const key = `L:${p.id}`;
          return (
            <button
              key={p.id}
              data-left={p.id}
              className={`match-item match-item--left ${q.leftMode === 'text' ? 'is-text' : ''} ${done ? 'is-done' : ''} ${sel?.side === 'L' && sel.id === p.id ? 'is-selected' : ''} ${shake.includes(key) ? 'is-shake' : ''} ${hintTarget === key ? 'is-glow' : ''}`}
              style={done ? { borderColor: PAIR_COLORS[i % PAIR_COLORS.length] } : undefined}
              onClick={() => tap('L', p.id)}
              disabled={done || solved}
              aria-label={q.leftMode === 'picture' ? `그림 ${i + 1}` : p.left}
            >
              {q.leftMode === 'picture' ? <Emoji char={p.emoji} className="match-item__img" /> : <span>{p.left}</span>}
              {done && <IconCheck className="match-item__check" />}
            </button>
          );
        })}
      </div>
      <div className="match__col match__col--right" role="group" aria-label="낱말">
        {rightOrder.map((id) => {
          const p = q.pairs.find((x) => x.id === id)!;
          const done = matched.includes(id);
          const key = `R:${id}`;
          const idx = q.pairs.findIndex((x) => x.id === id);
          return (
            <button
              key={id}
              data-right={id}
              className={`match-item match-item--right ${q.labelLang === 'en' ? 'is-en' : ''} ${done ? 'is-done' : ''} ${sel?.side === 'R' && sel.id === id ? 'is-selected' : ''} ${shake.includes(key) ? 'is-shake' : ''} ${hintTarget === key ? 'is-glow' : ''}`}
              style={done ? { borderColor: PAIR_COLORS[idx % PAIR_COLORS.length] } : undefined}
              onClick={() => tap('R', id)}
              disabled={done || solved}
            >
              {p.label}
              {done && <IconCheck className="match-item__check" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
