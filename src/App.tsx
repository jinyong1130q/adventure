import { useCallback, useEffect, useState } from 'react';
import { StoreProvider, useStore } from './hooks/useStore';
import { loadSave, bridge } from './storage/persistence';
import type { SaveData, Difficulty } from './storage/schema';
import type { Land } from './games/types';
import { GAMES, getGame } from './games/registry';
import { resolveDifficulty } from './services/progress';
import { audio } from './services/audio';
import { setVoiceVolume, stopSpeaking } from './services/speech';
import { HomePage, type HomeTarget } from './pages/HomePage';
import { FirstRunPage } from './pages/FirstRunPage';
import { LandPage } from './pages/LandPage';
import { DifficultyPage } from './pages/DifficultyPage';
import { PlayPage, type FinishPayload } from './pages/PlayPage';
import { ResultPage } from './pages/ResultPage';
import { DailyPage } from './pages/DailyPage';
import { GrowthPage } from './pages/GrowthPage';
import { CustomizePage } from './pages/CustomizePage';
import { ParentPage } from './pages/ParentPage';
import { ParentGate } from './components/ParentGate';
import { Modal } from './components/ui';
import { Character } from './characters/Character';

type Route =
  | { name: 'home' }
  | { name: 'land'; land: Land }
  | { name: 'difficulty'; gameId: string }
  | { name: 'play'; gameId: string; difficulty: Difficulty; nonce: number }
  | { name: 'result'; payload: FinishPayload; difficulty: Difficulty }
  | { name: 'daily' }
  | { name: 'growth' }
  | { name: 'customize' }
  | { name: 'parent' };

function Shell({ recovered }: { recovered: boolean }) {
  const store = useStore();
  const { save } = store;
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [gate, setGate] = useState<null | 'parent' | 'extend'>(null);
  const [closing, setClosing] = useState(false);
  const [showRecovered, setShowRecovered] = useState(recovered);
  const [resting, setResting] = useState(false);

  /* ---------- 소리 ---------- */
  useEffect(() => {
    audio.setVolumes(save.settings.sfx, save.settings.bgm);
    setVoiceVolume(save.settings.voice);
  }, [save.settings.sfx, save.settings.bgm, save.settings.voice]);

  useEffect(() => {
    audio.startBgm();
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    const onVis = () => audio.suspendForHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  /* ---------- 플레이 시간 (화면이 보일 때만) ---------- */
  useEffect(() => {
    const t = window.setInterval(() => {
      if (!document.hidden) store.addPlaySeconds(10);
    }, 10000);
    return () => window.clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 저장하고 끝내기 (저장 실패 시 끝내지 않고 알림) ---------- */
  const [quitting, setQuitting] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const saveAndQuit = async () => {
    setQuitting(true);
    const ok = await store.flush();
    setQuitting(false);
    if (ok) {
      await bridge?.quit();
    } else {
      setClosing(false);
      setSaveFailed(true);
    }
  };

  /* ---------- 창 닫기 확인 ---------- */
  useEffect(() => {
    if (!bridge) return;
    return bridge.onConfirmClose(() => setClosing(true));
  }, []);

  const limit = save.settings.dailyLimitMin;
  const limitReached = limit > 0 && save.today.playSec >= (limit + save.today.extraMin) * 60;

  const go = useCallback(
    (r: Route) => {
      stopSpeaking();
      if (limitReached && (r.name === 'difficulty' || r.name === 'play')) {
        setResting(true);
        return;
      }
      setRoute(r);
    },
    [limitReached],
  );

  const startGame = (gameId: string) => go({ name: 'difficulty', gameId });

  const onHome = (t: HomeTarget) => {
    switch (t) {
      case 'start': {
        // 아직 안 해 본 게임부터, 모두 해 봤으면 별점이 가장 낮은 게임을 추천
        const age = save.ageMode ?? 'kinder';
        const list = GAMES.filter((g) => g.age === age);
        const fresh = list.find((g) => !save.games[g.id]?.plays);
        const pickGame = fresh ?? [...list].sort((a, b) => (save.games[a.id]?.bestRating ?? 0) - (save.games[b.id]?.bestRating ?? 0))[0];
        startGame(pickGame.id);
        break;
      }
      case 'korean':
      case 'english':
        go({ name: 'land', land: t });
        break;
      case 'daily':
        go({ name: 'daily' });
        break;
      case 'growth':
        go({ name: 'growth' });
        break;
      case 'customize':
        go({ name: 'customize' });
        break;
      case 'parent':
        setGate('parent');
        break;
    }
  };

  const back = useCallback(() => {
    setRoute((r) => {
      if (r.name === 'difficulty') {
        const g = getGame(r.gameId);
        return g ? { name: 'land', land: g.land } : { name: 'home' };
      }
      return { name: 'home' };
    });
  }, []);

  // Esc = 뒤로 (게임 화면은 자체적으로 일시정지)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || gate || closing || resting || saveFailed) return;
      if (route.name === 'home' || route.name === 'play') return;
      back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [route.name, gate, closing, resting, saveFailed, back]);

  let page: JSX.Element;
  // 처음 실행: 연령 선택 화면. (닫기 확인·저장 복구 안내 같은 공통 창은 아래에서 함께 그립니다)
  if (!save.ageMode) page = <FirstRunPage onChoose={(a) => store.setAgeMode(a)} />;
  else switch (route.name) {
    case 'home':
      page = <HomePage onGo={onHome} />;
      break;
    case 'land':
      page = <LandPage land={route.land} onBack={() => go({ name: 'home' })} onPick={startGame} />;
      break;
    case 'difficulty':
      page = (
        <DifficultyPage
          gameId={route.gameId}
          onBack={back}
          onStart={(d) => go({ name: 'play', gameId: route.gameId, difficulty: d, nonce: Date.now() })}
        />
      );
      break;
    case 'play': {
      const g = getGame(route.gameId);
      page = (
        <PlayPage
          key={route.nonce}
          gameId={route.gameId}
          difficulty={route.difficulty}
          onExit={() => (route.gameId === 'daily' ? go({ name: 'daily' }) : g ? go({ name: 'land', land: g.land }) : go({ name: 'home' }))}
          onFinish={(payload) => setRoute({ name: 'result', payload, difficulty: route.difficulty })}
        />
      );
      break;
    }
    case 'result': {
      const r = route.payload.result;
      page = (
        <ResultPage
          payload={route.payload}
          onRetry={() => go({ name: 'play', gameId: r.daily ? 'daily' : r.gameId, difficulty: r.daily ? route.difficulty : resolveRetry(r.gameId, route.difficulty), nonce: Date.now() })}
          onChoose={() => {
            if (r.daily) go({ name: 'growth' });
            else {
              const g = getGame(r.gameId);
              go(g ? { name: 'land', land: g.land } : { name: 'home' });
            }
          }}
          onHome={() => go({ name: 'home' })}
        />
      );
      break;
    }
    case 'daily':
      page = <DailyPage onBack={() => go({ name: 'home' })} onStart={() => go({ name: 'play', gameId: 'daily', difficulty: save.ageMode === 'elem' ? 'normal' : 'easy', nonce: Date.now() })} />;
      break;
    case 'growth':
      page = <GrowthPage onBack={() => go({ name: 'home' })} />;
      break;
    case 'customize':
      page = <CustomizePage onBack={() => go({ name: 'home' })} />;
      break;
    case 'parent':
      page = <ParentPage onBack={() => go({ name: 'home' })} onQuit={() => void saveAndQuit()} />;
      break;
  }

  // 다시 하기: 아이가 고른 난이도 유지 (보호자가 고정했다면 그 단계)
  function resolveRetry(gameId: string, d: Difficulty): Difficulty {
    return save.settings.kidCanChooseDifficulty ? d : resolveDifficulty(save, gameId);
  }

  return (
    <div className="app">
      <div key={route.name === 'play' ? `play-${route.nonce}` : route.name} className="app__page">
        {page}
      </div>

      {gate && (
        <ParentGate
          reason={gate === 'parent' ? '보호자 메뉴' : '학습 시간 늘리기'}
          onCancel={() => setGate(null)}
          onPass={() => {
            if (gate === 'parent') setRoute({ name: 'parent' });
            else {
              store.extendToday(15);
              setResting(false);
            }
            setGate(null);
          }}
        />
      )}

      {resting && !gate && (
        <Modal labelledBy="rest-title">
          <Character id={save.character.selected} expression="smile" size={140} animate="idle" className="modal__char" />
          <h2 id="rest-title">오늘은 충분히 공부했어요!</h2>
          <p>눈과 몸을 쉬어 주세요. 꾸미기와 나의 성장은 계속 볼 수 있어요. 내일 또 만나요!</p>
          <div className="modal__actions">
            <button className="btn btn--go btn--big" autoFocus onClick={() => setResting(false)}>
              알았어요
            </button>
            <button className="btn btn--soft" onClick={() => setGate('extend')}>
              어른이 시간 더 주기
            </button>
          </div>
        </Modal>
      )}

      {closing && (
        <Modal onClose={() => setClosing(false)} labelledBy="close-title">
          <Character id={save.character.selected} expression="sad" size={130} animate="idle" className="modal__char" />
          <h2 id="close-title">정말 그만할까요?</h2>
          <p>지금까지 모은 별과 기록을 저장하고 끝내요.</p>
          <div className="modal__actions">
            <button className="btn btn--go btn--big" autoFocus onClick={() => setClosing(false)}>
              계속 놀래요
            </button>
            <button className="btn btn--big" disabled={quitting} onClick={() => void saveAndQuit()}>
              그만할래요
            </button>
          </div>
        </Modal>
      )}

      {saveFailed && (
        <Modal onClose={() => setSaveFailed(false)} labelledBy="savefail-title">
          <h2 id="savefail-title">저장하지 못했어요</h2>
          <p>기록을 파일에 쓰지 못했어요. 디스크 공간이나 보안 프로그램을 확인한 뒤 다시 시도해 주세요. 지금 끝내면 이번에 한 기록이 사라질 수 있어요.</p>
          <div className="modal__actions">
            <button className="btn btn--go btn--big" autoFocus onClick={() => void saveAndQuit()}>
              다시 저장하기
            </button>
            <button className="btn btn--big" onClick={() => setSaveFailed(false)}>
              계속 놀래요
            </button>
            <button className="btn btn--soft" onClick={() => void bridge?.quit()}>
              저장하지 않고 끝내기
            </button>
          </div>
        </Modal>
      )}

      {showRecovered && (
        <Modal onClose={() => setShowRecovered(false)} labelledBy="rec-title">
          <h2 id="rec-title">저장 파일을 읽지 못했어요</h2>
          <p>저장 파일이 손상되어 처음부터 시작해요. 게임은 정상적으로 할 수 있어요.</p>
          <div className="modal__actions">
            <button className="btn btn--primary btn--big" autoFocus onClick={() => setShowRecovered(false)}>
              확인
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function App() {
  const [boot, setBoot] = useState<{ data: SaveData; recovered: boolean } | null>(null);
  useEffect(() => {
    void loadSave().then(setBoot);
  }, []);
  if (!boot) {
    return (
      <div className="boot" aria-busy="true">
        <Character id="tori" expression="smile" size={160} />
        <p>탐험 준비 중…</p>
      </div>
    );
  }
  return (
    <StoreProvider initial={boot.data}>
      <Shell recovered={boot.recovered} />
    </StoreProvider>
  );
}
