import { GAMES } from '../games/registry';
import type { Land } from '../games/types';
import type { AgeMode } from '../storage/schema';
import { useStore } from '../hooks/useStore';
import { Character } from '../characters/Character';
import { Rating, StarBadge, TopBar } from '../components/ui';
import { audio } from '../services/audio';
import { Emoji, hasEmojiImage } from '../components/Emoji';

const LAND_INFO: Record<Land, { title: string; guide: 'tori' | 'piko'; hello: Record<AgeMode, string> }> = {
  korean: {
    title: '한글 나라',
    guide: 'tori',
    hello: { kinder: '자음, 모음, 낱말 친구들이 기다려요!', elem: '낱말을 완성하고 문장을 만들어 봐요!' },
  },
  english: {
    title: '영어 나라',
    guide: 'piko',
    hello: { kinder: 'ABC 친구들을 만나러 가요!', elem: '영어 단어와 문장에 도전해요!' },
  },
};

export function LandPage({ land, onBack, onPick }: { land: Land; onBack(): void; onPick(gameId: string): void }) {
  const { save, setAgeMode } = useStore();
  const age: AgeMode = save.ageMode ?? 'kinder';
  const info = LAND_INFO[land];
  const games = GAMES.filter((g) => g.land === land && g.age === age);

  return (
    <div className={`screen land land--${land}`}>
      <TopBar title={info.title} onBack={onBack} backLabel="지도" right={<StarBadge count={save.stars} />} />
      <div className="land__intro">
        <Character id={info.guide} expression="happy" size={120} />
        <div className="bubble">{info.hello[age]}</div>
        <div className="age-tabs" role="tablist" aria-label="학년 고르기">
          {(['kinder', 'elem'] as const).map((a) => (
            <button
              key={a}
              role="tab"
              aria-selected={age === a}
              className={`age-tab ${age === a ? 'is-on' : ''}`}
              onClick={() => {
                audio.play('click');
                setAgeMode(a);
              }}
            >
              <Emoji char={a === 'kinder' ? '🐣' : '🎒'} />
              {a === 'kinder' ? '유치원' : '초등학생'}
            </button>
          ))}
        </div>
      </div>

      <div className="stones">
        <svg className="stones__path" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2 18 C18 4 30 28 50 15 S82 4 98 16" />
        </svg>
        {games.map((g, i) => {
          const st = save.games[g.id];
          return (
            <button
              key={g.id}
              className={`stone stone--${i % 4}`}
              onClick={() => {
                audio.play('click');
                onPick(g.id);
              }}
            >
              <span className="stone__step">{i + 1}단계</span>
              {hasEmojiImage(g.icon) ? (
                <Emoji char={g.icon} className="stone__icon" />
              ) : (
                <span className="stone__icon is-glyph" aria-hidden="true">
                  {g.icon}
                </span>
              )}
              <span className="stone__title">{g.title}</span>
              <span className="stone__desc">{g.short}</span>
              <span className="stone__record">
                <Rating value={st?.bestRating ?? 0} label={`최고 별점 ${st?.bestRating ?? 0}개`} />
                {st?.plays ? <small>최고 {st.best}점</small> : <small>아직 안 해 봤어요</small>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
