import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconBack, IconSpeaker, IconStar } from './Icons';
import { audio } from '../services/audio';
import { speak, type Lang } from '../services/speech';

export function BackButton({ onClick, label = '뒤로' }: { onClick: () => void; label?: string }) {
  return (
    <button
      className="back-btn"
      onClick={() => {
        audio.play('click');
        onClick();
      }}
      aria-label={label}
    >
      <IconBack />
      <span>{label}</span>
    </button>
  );
}

export function StarBadge({ count }: { count: number }) {
  const [pulse, setPulse] = useState(false);
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) {
      setPulse(true);
      const t = window.setTimeout(() => setPulse(false), 650);
      prev.current = count;
      return () => window.clearTimeout(t);
    }
    prev.current = count;
  }, [count]);
  return (
    <div className={`star-badge ${pulse ? 'is-pulse' : ''}`} aria-label={`별 ${count}개`}>
      <IconStar />
      <span>{count}</span>
    </div>
  );
}

export function TopBar({ title, onBack, right, backLabel }: { title?: ReactNode; onBack?: () => void; right?: ReactNode; backLabel?: string }) {
  return (
    <header className="topbar">
      {onBack && <BackButton onClick={onBack} label={backLabel} />}
      <h1 className="topbar__title">{title}</h1>
      {right}
    </header>
  );
}

export function Rating({ value, max = 3, label }: { value: number; max?: number; label?: string }) {
  return (
    <span className="rating" aria-label={label ?? `별 ${max}개 중 ${value}개`}>
      {Array.from({ length: max }, (_, i) => (
        <IconStar key={i} filled={i < value} />
      ))}
    </span>
  );
}

export function Modal({ children, onClose, labelledBy }: { children: ReactNode; onClose?: () => void; labelledBy?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className="modal">{children}</div>
    </div>
  );
}

export function SpeakButton({ text, lang, label = '들어 보기', size = 'md' }: { text: string; lang: Lang; label?: string; size?: 'md' | 'sm' }) {
  const [state, setState] = useState<'idle' | 'playing' | 'none'>('idle');
  return (
    <button
      className={`speak-btn speak-btn--${size} ${state === 'none' ? 'is-none' : ''} ${state === 'playing' ? 'is-playing' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        const ok = speak(text, lang);
        setState(ok ? 'playing' : 'none');
        window.setTimeout(() => setState('idle'), ok ? 1200 : 1800);
      }}
      aria-label={`${label}: ${text}`}
      title={state === 'none' ? '이 컴퓨터에서 쓸 수 있는 음성이 없어요' : label}
    >
      <IconSpeaker />
      {state === 'none' && <span className="speak-btn__none">소리 없음</span>}
    </button>
  );
}
