import { useEffect, useMemo, useState } from 'react';
import type { ChoiceQuestion } from '../types';
import type { BoardProps } from './types';
import { SpeakButton } from '../../components/ui';
import { IconCheck, IconRetry } from '../../components/Icons';
import { Emoji } from '../../components/Emoji';

export function ChoiceBoard({ question: q, mistakes, solved, onCorrect, onWrong, onReveal }: BoardProps<ChoiceQuestion>) {
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => setPicked([]), [q.id]);

  // 두 번 틀리면 오답 일부를 치워 줍니다.
  const removed = useMemo(() => {
    if (mistakes < 2) return [] as string[];
    const wrongs = q.options.map((o) => o.id).filter((id) => id !== q.answerId && !picked.includes(id));
    return wrongs.slice(0, Math.floor(wrongs.length / 2));
  }, [mistakes, q, picked]);

  const choose = (id: string) => {
    if (solved || picked.includes(id) || removed.includes(id)) return;
    if (id === q.answerId) {
      onCorrect();
      return;
    }
    const nextPicked = [...picked, id];
    setPicked(nextPicked);
    const remaining = q.options.filter((o) => !nextPicked.includes(o.id) && !removed.includes(o.id));
    if (remaining.length <= 1) onReveal();
    else onWrong();
  };

  // 키보드 1~9 로 선택
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) choose(q.options[n - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const v = q.visual;
  const answer = q.options.find((o) => o.id === q.answerId);
  const glow = mistakes >= 3 && !solved;

  return (
    <div className={`choice choice--${q.optionStyle}`}>
      <div className="choice__visual">
        {v.emoji && (
          <div className="picture-card" aria-hidden="true">
            <Emoji char={v.emoji} className="picture-card__img" />
          </div>
        )}
        <div className="choice__text">
          {v.tiles && (
            <div className="tiles" aria-label={v.tiles.map((t) => t ?? '빈칸').join(' ')}>
              {v.tiles.map((t, i) => (
                <span key={i} className={`tile ${t === null ? (solved ? 'tile--filled' : 'tile--blank') : ''}`}>
                  {t ?? (solved ? answer?.label : '?')}
                </span>
              ))}
            </div>
          )}
          {v.big && <div className={`choice__big ${v.big.length > 8 ? 'is-long' : ''} ${v.bigLang === 'en' ? 'is-en' : ''}`}>{v.big}</div>}
          {v.sub && <div className="choice__sub">{v.sub}</div>}
          {q.promptSpeak && <SpeakButton text={q.promptSpeak.text} lang={q.promptSpeak.lang} />}
        </div>
      </div>
      <div className={`choice__options choice__options--n${q.options.length}`} role="group" aria-label="답 고르기">
        {q.options.map((o, i) => {
          const isPicked = picked.includes(o.id);
          const isRemoved = removed.includes(o.id);
          const isAnswer = o.id === q.answerId;
          const state = solved && isAnswer ? 'is-correct' : isPicked ? 'is-wrong' : isRemoved ? 'is-removed' : glow && isAnswer ? 'is-glow' : '';
          return (
            <button
              key={o.id}
              className={`option ${state} ${o.lang === 'en' ? 'is-en' : ''}`}
              onClick={() => choose(o.id)}
              disabled={solved || isPicked || isRemoved}
              aria-label={`${i + 1}번 ${o.label}${isPicked ? ' (다시 골라요)' : ''}${solved && isAnswer ? ' (정답)' : ''}`}
            >
              <span className="option__key" aria-hidden="true">
                {i + 1}
              </span>
              {o.emoji && <Emoji char={o.emoji} className="option__emoji" />}
              <span className="option__label">{o.label}</span>
              {solved && isAnswer && <IconCheck className="option__mark" />}
              {isPicked && <IconRetry className="option__mark" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
