import { StrictMode, Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jua/400.css';
import '@fontsource/gowun-dodum/400.css';
import './styles/base.css';
import './styles/home.css';
import './styles/game.css';
import './styles/pages.css';
import { App } from './App';

/** 예기치 못한 오류가 나도 하얀 화면 대신 다시 시작 버튼을 보여 줍니다. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('[app] 화면 오류', error);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="boot">
          <h1>앗, 잠깐 문제가 생겼어요</h1>
          <p>버튼을 누르면 지도에서 다시 시작해요. 모은 별과 기록은 그대로예요.</p>
          <button className="btn btn--primary btn--big" onClick={() => window.location.reload()}>
            다시 시작
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
