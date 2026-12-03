import { useEffect, useState } from 'react';
import type { FinishPayload } from './PlayPage';
import { getGame } from '../games/registry';
import { Character } from '../characters/Character';
import { IconStar } from '../components/Icons';
import { StarBadge } from '../components/ui';
import { BADGES } from '../services/progress';
import { useStore } from '../hooks/useStore';
import { audio } from '../services/audio';
import { expressionFromItem } from '../characters/Character';
import { Emoji } from '../components/Emoji';

const DIFF_LABEL = { easy: '쉬움', normal: '보통', hard: '어려움' } as const;

export function ResultPage({ payload, onRetry, onChoose, onHome }: { payload: FinishPayload; onRetry(): void; onChoose(): void; onHome(): void }) {
  const { save } = useStore();
  const { result: r, outcome: o } = payload;
  const game = r.daily ? undefined : getGame(r.gameId);
  const [shown, setShown] = useState(0);

  // 별점이 하나씩 차오르는 장면 (이 화면의 주인공)
  useEffect(() => {
    const timers = [1, 2, 3].map((n) =>
      window.setTimeout(() => {
        setShown(n);
        if (n <= o.rating) audio.play('star');
      }, 350 + n * 380),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [o.rating]);

  const headline = o.rating === 3 ? '참 잘했어요!' : o.rating === 2 ? '잘했어요!' : '끝까지 해냈어요!';
  const look = save.character.equipped;
  const showAuto = save.settings.difficultyMode === 'auto' && o.recommended && o.previousRecommended && o.recommended !== o.previousRecommended;

  return (
    <div className="screen result">
      <div className="result__card">
        <div className="result__hero">
          <Character id={save.character.selected} expression={o.rating >= 2 ? 'happy' : expressionFromItem(look.expression)} look={look} size={170} animate="jump" />
          <div>
            <p className="result__game">{r.daily ? '오늘의 도전' : `${game?.title} · ${DIFF_LABEL[r.difficulty]}`}</p>
            <h1 className="result__headline">{headline}</h1>
            <div className="result__stars" aria-label={`별점 3개 중 ${o.rating}개`}>
              {[1, 2, 3].map((n) => (
                <span key={n} className={`result__star ${shown >= n ? 'is-in' : ''} ${n <= o.rating ? 'is-on' : 'is-off'}`}>
                  <IconStar filled={n <= o.rating} />
                </span>
              ))}
            </div>
          </div>
        </div>

        <dl className="result__stats">
          <div>
            <dt>점수</dt>
            <dd>
              {r.score}점{o.newBest && <span className="ribbon">최고 기록!</span>}
            </dd>
          </div>
          <div>
            <dt>한 번에 맞힌 문제</dt>
            <dd>
              {r.correct} / {r.total}
            </dd>
          </div>
          <div>
            <dt>가장 긴 연속 정답</dt>
            <dd>{r.maxCombo}번</dd>
          </div>
        </dl>

        <div className="result__reward">
          <h2>
            받은 별 <b>{o.totalStars}개</b>
          </h2>
          <ul>
            <li>문제를 한 번에 맞혀서 ★{r.starsFromAnswers}</li>
            <li>스테이지 완료 보너스 ★{o.bonusStars}</li>
            {o.streakBonus > 0 && <li>{o.streakDays}일 연속 공부 보너스 ★{o.streakBonus}</li>}
            {o.dailyBonus > 0 && <li>오늘의 도전 완료 특별 보상 ★{o.dailyBonus}</li>}
          </ul>
          {o.newBadges.length > 0 && (
            <div className="result__badges">
              {o.newBadges.map((b) => (
                <span key={b} className="badge-pop">
                  <Emoji char={BADGES[b]?.icon ?? '⭐'} /> 새 배지: {BADGES[b]?.name}
                </span>
              ))}
            </div>
          )}
          {showAuto && (
            <p className="result__tip">
              {o.recommended === 'hard' || (o.recommended === 'normal' && o.previousRecommended === 'easy')
                ? `실력이 쑥쑥! 다음에는 ‘${DIFF_LABEL[o.recommended!]}’ 단계로 해 봐요.`
                : `다음에는 ‘${DIFF_LABEL[o.recommended!]}’ 단계로 천천히 연습해 봐요.`}
            </p>
          )}
        </div>

        <div className="result__actions">
          <button className="btn btn--go btn--big" onClick={onRetry} autoFocus>
            다시 하기
          </button>
          <button className="btn btn--primary btn--big" onClick={onChoose}>
            {r.daily ? '나의 성장 보기' : '다른 게임'}
          </button>
          <button className="btn btn--big" onClick={onHome}>
            지도로
          </button>
        </div>
      </div>
      <div className="result__starbank">
        <StarBadge count={save.stars} />
      </div>
    </div>
  );
}
