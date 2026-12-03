import type { ReactNode } from 'react';
import { Character, expressionFromItem } from '../characters/Character';
import { StarBadge } from '../components/ui';
import { IconLock } from '../components/Icons';
import { useStore } from '../hooks/useStore';
import { audio } from '../services/audio';
import { todayKey } from '../utils/date';
import { Emoji } from '../components/Emoji';

export type HomeTarget = 'start' | 'korean' | 'english' | 'daily' | 'growth' | 'customize' | 'parent';

/** 섬 하나: 모래 둘레 + 풀밭 + 그 위의 그림 */
function Island({ tone, children, label, sub, onClick, className = '', badge }: { tone: string; children: ReactNode; label: string; sub?: string; onClick(): void; className?: string; badge?: ReactNode }) {
  return (
    <button
      className={`island island--${tone} ${className}`}
      onClick={() => {
        audio.play('click');
        onClick();
      }}
      aria-label={sub ? `${label}: ${sub}` : label}
    >
      <svg className="island__ground" viewBox="0 0 220 120" aria-hidden="true">
        <ellipse cx="110" cy="78" rx="104" ry="36" fill="#7FCBE0" opacity="0.6" />
        <path d="M14 70 C10 40 60 30 110 30 C170 30 214 40 206 72 C200 100 150 108 110 108 C60 108 18 98 14 70 Z" fill="var(--sand)" stroke="#2E3A63" strokeWidth="3.5" />
        <path d="M30 62 C30 42 70 36 110 36 C160 36 194 44 190 64 C186 80 150 86 110 86 C70 86 32 80 30 62 Z" className="island__grass" />
        <path d="M44 56 q6 -8 12 0 M150 50 q6 -8 12 0 M96 72 q5 -6 10 0" stroke="#2E3A63" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.35" />
      </svg>
      <span className="island__art">{children}</span>
      <span className="island__sign">
        <span className="island__label">{label}</span>
        {sub && <span className="island__sub">{sub}</span>}
      </span>
      {badge}
    </button>
  );
}

export function HomePage({ onGo }: { onGo(t: HomeTarget): void }) {
  const { save } = useStore();
  const { selected, equipped } = save.character;
  const dailyDone = save.daily.lastDone === todayKey();
  const ageLabel = save.ageMode === 'elem' ? '초등학생 탐험대' : '유치원 탐험대';

  return (
    <div className="screen home">
      <div className="home__sky" aria-hidden="true">
        <span className="cloud cloud--1" />
        <span className="cloud cloud--2" />
        <span className="cloud cloud--3" />
        <span className="sun" />
      </div>
      <svg className="home__sea" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 60 Q75 30 150 60 T300 60 T450 60 T600 60 T750 60 T900 60 T1050 60 T1200 60 V300 H0 Z" fill="var(--sea)" />
        <path d="M0 100 Q75 75 150 100 T300 100 T450 100 T600 100 T750 100 T900 100 T1050 100 T1200 100 V300 H0 Z" fill="var(--sea-deep)" opacity="0.55" />
      </svg>

      <header className="home__top">
        <div className="logo" aria-label="똑똑한 단어 탐험대">
          <span className="logo__small">동물 친구들과 떠나는</span>
          <span className="logo__main">
            똑똑한 <em>단어</em> 탐험대
          </span>
        </div>
        <div className="home__top-right">
          <span className="age-chip">{ageLabel}</span>
          <StarBadge count={save.stars} />
          <button className="parent-btn" onClick={() => onGo('parent')} aria-label="보호자 설정 (어른용)">
            <IconLock />
            <span>보호자</span>
          </button>
        </div>
      </header>

      <div className="map">
        <svg className="map__paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M50 64 C38 60 30 52 21 42" />
          <path d="M50 64 C62 60 70 52 79 42" />
          <path d="M50 58 C50 44 50 34 50 22" />
          <path d="M46 72 C38 80 28 82 18 82" />
          <path d="M54 72 C62 80 72 82 82 82" />
        </svg>

        <Island tone="korean" label="한글 나라" sub="자음 · 모음 · 낱말" onClick={() => onGo('korean')} className="map__korean">
          <svg viewBox="0 0 120 110" className="castle" aria-hidden="true">
            <rect x="22" y="40" width="76" height="60" rx="6" fill="#FFB59A" stroke="#2E3A63" strokeWidth="3.5" />
            <rect x="12" y="24" width="26" height="76" rx="5" fill="#FFC9B4" stroke="#2E3A63" strokeWidth="3.5" />
            <rect x="82" y="24" width="26" height="76" rx="5" fill="#FFC9B4" stroke="#2E3A63" strokeWidth="3.5" />
            <path d="M8 26 L25 6 L42 26 Z M78 26 L95 6 L112 26 Z" fill="#E85D75" stroke="#2E3A63" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M48 100 V78 a12 12 0 0 1 24 0 V100" fill="#2E3A63" />
            <text x="60" y="66" textAnchor="middle" fontSize="26" fontFamily="Jua" fill="#2E3A63">가</text>
          </svg>
        </Island>

        <Island tone="english" label="영어 나라" sub="ABC · 단어 · 문장" onClick={() => onGo('english')} className="map__english">
          <svg viewBox="0 0 120 110" className="castle" aria-hidden="true">
            <rect x="34" y="20" width="52" height="82" rx="8" fill="#C9B8F2" stroke="#2E3A63" strokeWidth="3.5" />
            <path d="M28 24 L60 0 L92 24 Z" fill="#6CC3EE" stroke="#2E3A63" strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="60" cy="44" r="13" fill="#FFF" stroke="#2E3A63" strokeWidth="3" />
            <text x="60" y="50" textAnchor="middle" fontSize="17" fontFamily="Jua" fill="#2E3A63">A</text>
            <rect x="14" y="62" width="24" height="40" rx="5" fill="#FFE48A" stroke="#2E3A63" strokeWidth="3.5" />
            <rect x="82" y="62" width="24" height="40" rx="5" fill="#FFE48A" stroke="#2E3A63" strokeWidth="3.5" />
            <text x="26" y="88" textAnchor="middle" fontSize="15" fontFamily="Jua" fill="#2E3A63">B</text>
            <text x="94" y="88" textAnchor="middle" fontSize="15" fontFamily="Jua" fill="#2E3A63">C</text>
            <path d="M50 102 V84 a10 10 0 0 1 20 0 V102" fill="#2E3A63" />
          </svg>
        </Island>

        <Island
          tone="daily"
          label="오늘의 도전"
          sub={dailyDone ? '오늘 완료!' : '하루 8문제'}
          onClick={() => onGo('daily')}
          className="map__daily"
          badge={!dailyDone ? <span className="island__new">새 도전</span> : <span className="island__done">✔</span>}
        >
          <svg viewBox="0 0 120 100" className="chest" aria-hidden="true">
            <rect x="16" y="44" width="88" height="50" rx="8" fill="#F6C94C" stroke="#2E3A63" strokeWidth="3.5" />
            <path d="M16 50 Q16 18 60 18 Q104 18 104 50 Z" fill={dailyDone ? '#F6C94C' : '#FFE48A'} stroke="#2E3A63" strokeWidth="3.5" />
            <rect x="52" y="44" width="16" height="20" rx="4" fill="#E85D75" stroke="#2E3A63" strokeWidth="3" />
            <path d="M30 26 L34 14 M60 12 V2 M90 26 L86 14" stroke="#FFD23F" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </Island>

        <Island tone="dress" label="캐릭터 꾸미기" sub="별로 옷 입히기" onClick={() => onGo('customize')} className="map__dress">
          <svg viewBox="0 0 120 100" aria-hidden="true">
            <rect x="24" y="14" width="72" height="80" rx="10" fill="#FF9EC7" stroke="#2E3A63" strokeWidth="3.5" />
            <path d="M60 14 V94" stroke="#2E3A63" strokeWidth="3" />
            <circle cx="52" cy="54" r="4" fill="#2E3A63" />
            <circle cx="68" cy="54" r="4" fill="#2E3A63" />
            <path d="M34 4 L60 0 L86 4 L80 12 H40 Z" fill="#FFE48A" stroke="#2E3A63" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </Island>

        <Island tone="growth" label="나의 성장" sub="별 · 배지 · 기록" onClick={() => onGo('growth')} className="map__growth">
          <svg viewBox="0 0 120 100" aria-hidden="true">
            <rect x="54" y="52" width="12" height="42" rx="4" fill="#B9824F" stroke="#2E3A63" strokeWidth="3" />
            <circle cx="60" cy="38" r="30" fill="#7CCB7A" stroke="#2E3A63" strokeWidth="3.5" />
            <circle cx="46" cy="32" r="6" fill="#FF6F91" />
            <circle cx="72" cy="28" r="6" fill="#FF6F91" />
            <circle cx="64" cy="48" r="6" fill="#FF6F91" />
          </svg>
        </Island>

        <div className="map__start">
          <div className="start-greeting bubble bubble--down">어디로 떠나 볼까?</div>
          <Character id={selected} expression={expressionFromItem(equipped.expression)} look={equipped} size={150} className="map__hero" />
          <button
            className="start-btn"
            onClick={() => {
              audio.play('cheer');
              onGo('start');
            }}
          >
            <Emoji char="⛵" className="start-btn__flag" />
            게임 시작
          </button>
        </div>
      </div>
    </div>
  );
}
