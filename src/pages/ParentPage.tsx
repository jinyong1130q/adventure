import { useEffect, useState } from 'react';
import { useStore } from '../hooks/useStore';
import { GAMES, getGame } from '../games/registry';
import { landProgress } from '../services/progress';
import { Modal, TopBar } from '../components/ui';
import { audio } from '../services/audio';
import { canSpeak, speak, voiceFileCount } from '../services/speech';
import { bridge } from '../storage/persistence';
import { formatDateTime, formatDuration } from '../utils/date';
import type { DifficultyMode } from '../storage/schema';

type Tab = 'report' | 'settings' | 'data';

const DIFF_NAME = { easy: '쉬움', normal: '보통', hard: '어려움' } as const;
const LIMITS = [0, 20, 30, 45, 60, 90];

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

export function ParentPage({ onBack, onQuit }: { onBack(): void; onQuit(): void }) {
  const { save, updateSettings, setAgeMode, resetAll, extendToday } = useStore();
  const [tab, setTab] = useState<Tab>('report');
  const [resetStep, setResetStep] = useState(0);
  const [isFull, setIsFull] = useState(false);
  const [voices, setVoices] = useState({ ko: false, en: false });
  const s = save.settings;

  useEffect(() => {
    void bridge?.isFullscreen().then(setIsFull);
    const offFull = bridge?.onFullscreenChanged(setIsFull); // F11 로 바꿔도 체크 상태 맞추기
    const check = () => setVoices({ ko: canSpeak('ko'), en: canSpeak('en') });
    check();
    const t = window.setTimeout(check, 800);
    return () => {
      window.clearTimeout(t);
      offFull?.();
    };
  }, []);

  const ko = landProgress(save, 'korean');
  const en = landProgress(save, 'english');
  const allCorrect = Object.values(save.games).reduce((a, g) => a + g.correct, 0);
  const allTotal = Object.values(save.games).reduce((a, g) => a + g.total, 0);
  const recent = save.log.slice(-12).reverse();
  const limitMin = s.dailyLimitMin;
  const todayMin = Math.floor(save.today.playSec / 60);

  return (
    <div className="screen parent">
      <TopBar title="보호자 설정" onBack={onBack} backLabel="지도" />
      <div className="parent__tabs" role="tablist">
        {(
          [
            ['report', '학습 현황'],
            ['settings', '설정'],
            ['data', '데이터 · 종료'],
          ] as const
        ).map(([id, name]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`parent-tab ${tab === id ? 'is-on' : ''}`} onClick={() => setTab(id)}>
            {name}
          </button>
        ))}
      </div>

      <div className="parent__body">
        {tab === 'report' && (
          <div className="report">
            <div className="kpis">
              <div className="kpi">
                <span>전체 정답률</span>
                <b>{allTotal ? pct(allCorrect / allTotal) : '—'}</b>
                <small>첫 시도에 맞힌 비율</small>
              </div>
              <div className="kpi">
                <span>학습한 단어·글자</span>
                <b>{save.learned.ko.length + save.learned.en.length}</b>
                <small>
                  한글 {save.learned.ko.length} · 영어 {save.learned.en.length}
                </small>
              </div>
              <div className="kpi">
                <span>총 플레이 시간</span>
                <b>{formatDuration(save.playTimeSec)}</b>
                <small>오늘 {formatDuration(save.today.playSec)}</small>
              </div>
              <div className="kpi">
                <span>오늘의 도전</span>
                <b>{save.daily.doneCount}회</b>
                <small>연속 학습 {save.streak.count}일</small>
              </div>
            </div>

            <div className="progress-pair">
              {[
                { name: '한글 학습 진도', p: ko },
                { name: '영어 학습 진도', p: en },
              ].map(({ name, p }) => (
                <div key={name} className="progress-box">
                  <h3>{name}</h3>
                  <div className="meter" role="progressbar" aria-valuenow={p.played} aria-valuemax={p.total} aria-label={name}>
                    <i style={{ width: `${(p.played / p.total) * 100}%` }} />
                  </div>
                  <p>
                    게임 {p.played}/{p.total}개 해 봄 · 정답률 {p.played ? pct(p.accuracy) : '—'}
                  </p>
                </div>
              ))}
            </div>

            <h3 className="parent__h">게임별 기록</h3>
            <table className="ptable">
              <thead>
                <tr>
                  <th>게임</th>
                  <th>횟수</th>
                  <th>정답률</th>
                  <th>최고 점수</th>
                  <th>추천 단계</th>
                </tr>
              </thead>
              <tbody>
                {GAMES.map((g) => {
                  const st = save.games[g.id];
                  return (
                    <tr key={g.id}>
                      <td>
                        {g.land === 'korean' ? '한글' : '영어'}·{g.age === 'kinder' ? '유치원' : '초등'} {g.title}
                      </td>
                      <td>{st?.plays ?? 0}</td>
                      <td>{st && st.total ? pct(st.correct / st.total) : '—'}</td>
                      <td>{st?.best ?? 0}</td>
                      <td>{st ? DIFF_NAME[st.recommended] : '쉬움'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <h3 className="parent__h">최근 학습 기록</h3>
            {recent.length === 0 ? (
              <p className="parent__empty">아직 기록이 없어요. 게임을 한 판 끝내면 여기에 나타나요.</p>
            ) : (
              <table className="ptable">
                <thead>
                  <tr>
                    <th>시간</th>
                    <th>게임</th>
                    <th>단계</th>
                    <th>맞힘</th>
                    <th>점수</th>
                    <th>별</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((l, i) => (
                    <tr key={i}>
                      <td>{formatDateTime(l.at)}</td>
                      <td>{l.gameId === 'daily' ? '오늘의 도전' : getGame(l.gameId)?.title ?? l.gameId}</td>
                      <td>{DIFF_NAME[l.difficulty]}</td>
                      <td>
                        {l.correct}/{l.total}
                      </td>
                      <td>{l.score}</td>
                      <td>{l.stars}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'settings' && (
          <div className="settings">
            <fieldset className="field">
              <legend>난이도</legend>
              <div className="seg">
                {(
                  [
                    ['auto', '자동(정답률에 맞춤)'],
                    ['easy', '쉬움'],
                    ['normal', '보통'],
                    ['hard', '어려움'],
                  ] as [DifficultyMode, string][]
                ).map(([id, name]) => (
                  <button key={id} className={`seg__btn ${s.difficultyMode === id ? 'is-on' : ''}`} aria-pressed={s.difficultyMode === id} onClick={() => updateSettings({ difficultyMode: id })}>
                    {name}
                  </button>
                ))}
              </div>
              <p className="field__help">자동: 최근 두 판 정답률이 85% 이상이면 한 단계 올리고, 50% 미만이면 한 단계 내려서 추천해요.</p>
              <label className="toggle">
                <input type="checkbox" checked={s.kidCanChooseDifficulty} onChange={(e) => updateSettings({ kidCanChooseDifficulty: e.target.checked })} />
                <span>아이가 게임 시작 전에 난이도를 직접 고를 수 있게 하기</span>
              </label>
            </fieldset>

            <fieldset className="field">
              <legend>학습 단계</legend>
              <div className="seg">
                {(
                  [
                    ['kinder', '유치원'],
                    ['elem', '초등학생'],
                  ] as const
                ).map(([id, name]) => (
                  <button key={id} className={`seg__btn ${save.ageMode === id ? 'is-on' : ''}`} aria-pressed={save.ageMode === id} onClick={() => setAgeMode(id)}>
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend>소리</legend>
              {(
                [
                  ['sfx', '효과음'],
                  ['bgm', '배경음악'],
                  ['voice', '학습 음성'],
                ] as const
              ).map(([key, name]) => (
                <label key={key} className="slider">
                  <span>{name}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(s[key] * 100)}
                    onChange={(e) => updateSettings({ [key]: Number(e.target.value) / 100 })}
                    aria-label={`${name} 음량`}
                  />
                  <b>{s[key] === 0 ? '끔' : `${Math.round(s[key] * 100)}`}</b>
                </label>
              ))}
              <div className="field__row">
                <button className="btn btn--soft" onClick={() => audio.play('correct')}>
                  효과음 들어 보기
                </button>
                <button className="btn btn--soft" onClick={() => speak('사과', 'ko') || setVoices((v) => ({ ...v, ko: false }))}>
                  한국어 음성 확인
                </button>
                <button className="btn btn--soft" onClick={() => speak('apple', 'en') || setVoices((v) => ({ ...v, en: false }))}>
                  영어 음성 확인
                </button>
              </div>
              <p className="field__help">
                게임에 들어 있는 녹음: 한국어 {voiceFileCount('ko')}개 · 영어 {voiceFileCount('en')}개. 이 컴퓨터의 로컬 음성: 한국어 {voices.ko ? '있음' : '없음'} · 영어{' '}
                {voices.en ? '있음' : '없음'}. 녹음이 없는 낱말은 로컬 음성으로 읽고, 둘 다 없으면 소리 없이 진행돼요. (Windows 설정 → 시간 및 언어 → 음성에서 음성을
                추가할 수 있어요.)
              </p>
            </fieldset>

            <fieldset className="field">
              <legend>하루 학습 시간</legend>
              <div className="seg">
                {LIMITS.map((m) => (
                  <button key={m} className={`seg__btn ${limitMin === m ? 'is-on' : ''}`} aria-pressed={limitMin === m} onClick={() => updateSettings({ dailyLimitMin: m })}>
                    {m === 0 ? '제한 없음' : `${m}분`}
                  </button>
                ))}
              </div>
              <p className="field__help">
                오늘 {todayMin}분 사용{limitMin ? ` · 남은 시간 ${Math.max(0, limitMin + save.today.extraMin - todayMin)}분` : ''}. 시간이 다 되면 쉬어 가기 화면이 나타나요.
              </p>
              {limitMin > 0 && (
                <button className="btn btn--soft" onClick={() => extendToday(15)}>
                  오늘만 15분 더 주기
                </button>
              )}
            </fieldset>

            {bridge && (
              <fieldset className="field">
                <legend>화면</legend>
                <label className="toggle">
                  <input type="checkbox" checked={isFull} onChange={(e) => void bridge?.setFullscreen(e.target.checked).then(setIsFull)} />
                  <span>전체 화면 (키보드 F11 키로도 바꿀 수 있어요)</span>
                </label>
              </fieldset>
            )}
          </div>
        )}

        {tab === 'data' && (
          <div className="settings">
            <fieldset className="field">
              <legend>개인정보</legend>
              <p className="field__help">
                이 프로그램은 이름·생년월일 같은 개인정보를 묻지 않고, 인터넷으로 아무것도 보내지 않아요. 학습 기록은 이 컴퓨터에만 저장돼요.
              </p>
            </fieldset>
            <fieldset className="field">
              <legend>만든 재료와 출처</legend>
              <p className="field__help">
                그림(이모지): Twemoji — Copyright Twitter, Inc and other contributors, CC-BY 4.0. 글꼴: Jua, Gowun Dodum — SIL Open Font License 1.1. 캐릭터·지도 그림과
                효과음·배경음악은 이 게임에서 직접 만들었어요.
              </p>
            </fieldset>
            <fieldset className="field">
              <legend>진행 초기화</legend>
              <p className="field__help">별, 꾸미기 아이템, 게임 기록, 학습 기록이 모두 지워져요. 소리·난이도 설정은 그대로 남아요. 되돌릴 수 없어요.</p>
              <button className="btn btn--danger" onClick={() => setResetStep(1)}>
                모든 진행 기록 지우기
              </button>
            </fieldset>
            {bridge && (
              <fieldset className="field">
                <legend>프로그램 종료</legend>
                <button className="btn" onClick={onQuit}>
                  저장하고 끝내기
                </button>
              </fieldset>
            )}
          </div>
        )}
      </div>

      {resetStep > 0 && (
        <Modal onClose={() => setResetStep(0)} labelledBy="reset-title">
          <h2 id="reset-title">{resetStep === 1 ? '정말 모든 기록을 지울까요?' : '마지막 확인이에요'}</h2>
          <p>{resetStep === 1 ? `지금까지 모은 별 ${save.stars}개와 모든 기록이 사라져요.` : '‘지우기’를 누르면 바로 처음 상태가 돼요.'}</p>
          <div className="modal__actions">
            <button className="btn btn--big" autoFocus onClick={() => setResetStep(0)}>
              취소
            </button>
            <button
              className="btn btn--danger btn--big"
              onClick={() => {
                if (resetStep === 1) setResetStep(2);
                else {
                  resetAll();
                  setResetStep(0);
                  setTab('report');
                }
              }}
            >
              {resetStep === 1 ? '계속' : '지우기'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
