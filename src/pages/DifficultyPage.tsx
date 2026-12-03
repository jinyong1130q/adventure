import { useEffect } from 'react';
import { getGame } from '../games/registry';
import type { Difficulty } from '../storage/schema';
import { useStore } from '../hooks/useStore';
import { resolveDifficulty } from '../services/progress';
import { Character, CHARACTER_INFO } from '../characters/Character';
import { TopBar } from '../components/ui';
import { audio } from '../services/audio';
import { Emoji } from '../components/Emoji';

const LEVELS: { id: Difficulty; name: string; icon: string; desc: string }[] = [
  { id: 'easy', name: '쉬움', icon: '🌱', desc: '그림과 함께, 고를 것이 적어요' },
  { id: 'normal', name: '보통', icon: '🌼', desc: '고를 것이 많아지고 글자를 잘 봐야 해요' },
  { id: 'hard', name: '어려움', icon: '🌳', desc: '그림 도움 없이 글자로만 풀어요' },
];

export function DifficultyPage({ gameId, onBack, onStart }: { gameId: string; onBack(): void; onStart(d: Difficulty): void }) {
  const { save } = useStore();
  const game = getGame(gameId);
  const recommended = resolveDifficulty(save, gameId);
  const kidChooses = save.settings.kidCanChooseDifficulty;

  // 보호자가 난이도 선택을 막아 두었다면 바로 시작
  useEffect(() => {
    if (!kidChooses) onStart(recommended);
  }, [kidChooses]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!game || !kidChooses) return null;
  const guide = CHARACTER_INFO[game.guide];
  const fixed = save.settings.difficultyMode !== 'auto';

  return (
    <div className={`screen difficulty land--${game.land}`}>
      <TopBar title={game.title} onBack={onBack} />
      <div className="difficulty__body">
        <div className="difficulty__guide">
          <Character id={game.guide} expression="wow" size={170} />
          <div className="bubble">
            {guide.name}: 어떤 길로 갈까요?
            <br />
            <small>{fixed ? '보호자가 정한 단계에 표시가 있어요.' : '반짝이는 길이 지금 딱 좋아요!'}</small>
          </div>
        </div>
        <div className="levels">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              className={`level level--${l.id} ${recommended === l.id ? 'is-recommended' : ''}`}
              onClick={() => {
                audio.play('cheer');
                onStart(l.id);
              }}
              autoFocus={recommended === l.id}
            >
              <Emoji char={l.icon} className="level__icon" />
              <span className="level__name">{l.name}</span>
              <span className="level__desc">{l.desc}</span>
              {recommended === l.id && <span className="level__tag">{fixed ? '보호자 추천' : '추천'}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
