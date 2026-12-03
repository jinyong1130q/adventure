import { useStore } from '../hooks/useStore';
import { GAMES } from '../games/registry';
import { BADGES, landProgress } from '../services/progress';
import { Rating, StarBadge, TopBar } from '../components/ui';
import { Emoji } from '../components/Emoji';

/** 모은 별에 따라 자라는 나무 */
function GrowthTree({ stars }: { stars: number }) {
  const stage = stars >= 300 ? 4 : stars >= 120 ? 3 : stars >= 40 ? 2 : stars >= 10 ? 1 : 0;
  const fruits = Math.min(12, Math.floor(stars / 25));
  const fruitPos = [
    [70, 70], [128, 64], [96, 52], [56, 98], [142, 96], [100, 88], [80, 118], [122, 118], [44, 76], [156, 74], [100, 30], [66, 46],
  ];
  return (
    <svg viewBox="0 0 200 220" className="tree" role="img" aria-label={`성장 나무 ${stage + 1}단계`}>
      <ellipse cx="100" cy="206" rx="80" ry="12" fill="#7CCB7A" opacity="0.5" />
      {stage === 0 ? (
        <g>
          <path d="M100 204 V170" stroke="#4FA85A" strokeWidth="6" strokeLinecap="round" />
          <path d="M100 176 C84 170 80 156 88 150 C98 152 102 164 100 176 Z M100 172 C116 164 122 152 114 146 C104 150 100 162 100 172 Z" fill="#7CCB7A" stroke="#2E3A63" strokeWidth="3" />
        </g>
      ) : (
        <g>
          <path d={`M92 206 Q96 ${200 - stage * 20} 94 ${150 - stage * 10} L106 ${150 - stage * 10} Q104 ${200 - stage * 20} 108 206 Z`} fill="#B9824F" stroke="#2E3A63" strokeWidth="3" />
          <circle cx="100" cy={130 - stage * 14} r={30 + stage * 14} fill="#7CCB7A" stroke="#2E3A63" strokeWidth="3.5" />
          {stage >= 2 && <circle cx={68} cy={120 - stage * 8} r={20 + stage * 4} fill="#8FD68C" stroke="#2E3A63" strokeWidth="3" />}
          {stage >= 2 && <circle cx={134} cy={118 - stage * 8} r={20 + stage * 4} fill="#8FD68C" stroke="#2E3A63" strokeWidth="3" />}
          {fruitPos.slice(0, fruits).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y + (4 - stage) * 10} r="7" fill={i % 3 === 0 ? '#FFD23F' : '#FF6F91'} stroke="#2E3A63" strokeWidth="2" />
          ))}
        </g>
      )}
    </svg>
  );
}

export function GrowthPage({ onBack }: { onBack(): void }) {
  const { save } = useStore();
  const ko = landProgress(save, 'korean');
  const en = landProgress(save, 'english');
  const nextGoal = [10, 40, 120, 300].find((g) => g > save.totalStarsEarned);

  return (
    <div className="screen growth">
      <TopBar title="나의 성장" onBack={onBack} backLabel="지도" right={<StarBadge count={save.stars} />} />
      <div className="growth__body">
        <section className="growth__tree">
          <GrowthTree stars={save.totalStarsEarned} />
          <p className="growth__caption">
            지금까지 모은 별 <b>{save.totalStarsEarned}개</b>
            <br />
            {nextGoal ? `별 ${nextGoal - save.totalStarsEarned}개를 더 모으면 나무가 자라요!` : '나무가 다 자랐어요! 열매가 계속 열려요.'}
          </p>
        </section>

        <section className="growth__panel">
          <div className="growth__numbers">
            <div className="num num--ko">
              <b>{save.learned.ko.length}</b>
              <span>익힌 한글 글자·낱말</span>
            </div>
            <div className="num num--en">
              <b>{save.learned.en.length}</b>
              <span>익힌 영어 글자·단어</span>
            </div>
            <div className="num num--fire">
              <b>{save.streak.count}</b>
              <span>연속 공부한 날</span>
            </div>
          </div>
          <div className="lands">
            <div className="land-meter">
              <span>한글 나라</span>
              <div className="meter" role="progressbar" aria-valuenow={ko.played} aria-valuemax={ko.total} aria-label="한글 나라 게임 진행">
                <i style={{ width: `${(ko.played / ko.total) * 100}%` }} />
              </div>
              <small>
                게임 {ko.played}/{ko.total}
              </small>
            </div>
            <div className="land-meter land-meter--en">
              <span>영어 나라</span>
              <div className="meter" role="progressbar" aria-valuenow={en.played} aria-valuemax={en.total} aria-label="영어 나라 게임 진행">
                <i style={{ width: `${(en.played / en.total) * 100}%` }} />
              </div>
              <small>
                게임 {en.played}/{en.total}
              </small>
            </div>
          </div>

          <h2 className="growth__h">배지</h2>
          <div className="badges">
            {Object.entries(BADGES).map(([id, b]) => {
              const has = save.badges.includes(id);
              return (
                <div key={id} className={`badge ${has ? 'is-on' : ''}`} title={b.desc}>
                  <Emoji char={has ? b.icon : '❔'} className="badge__icon" />
                  <span className="badge__name">{b.name}</span>
                  <span className="sr-only">{has ? '받음' : '아직'}: {b.desc}</span>
                </div>
              );
            })}
          </div>

          <h2 className="growth__h">게임 기록</h2>
          <ul className="records">
            {GAMES.map((g) => {
              const s = save.games[g.id];
              return (
                <li key={g.id} className={s?.plays ? '' : 'is-empty'}>
                  <span className="records__name">
                    {g.land === 'korean' ? '한글' : '영어'} · {g.title}
                  </span>
                  <Rating value={s?.bestRating ?? 0} />
                  <span className="records__best">{s?.plays ? `${s.best}점` : '—'}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
